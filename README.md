# Lista de Tarefas — Elysia + React + Docker + Kubernetes

Projeto de estudo com um CRUD simples de **Lista de Tarefas** (criar, listar, editar, concluir e excluir) empacotado em containers Docker e orquestrado em um cluster **Kubernetes** local com **Kind**.

---

## O que é Kubernetes (resumo direto)

Um **cluster Kubernetes** é um conjunto de máquinas (físicas ou virtuais) trabalhando juntas para manter aplicações em containers sempre no ar:

* **Control Plane (Servidor Chefe / cérebro):** não roda sua aplicação. Ele guarda o que você pediu e vigia o cluster o tempo todo:
  * `kube-apiserver`: porta de entrada para os comandos (`kubectl`).
  * `etcd`: banco chave-valor que guarda o estado desejado (ex.: *"2 réplicas do backend"*).
  * `kube-controller-manager`: compara o estado real com o desejado; se um Pod cair, manda criar outro.
  * `kube-scheduler`: escolhe em qual Worker Node livre o novo Pod vai rodar.
* **Worker Nodes (Servidores Operários):** as máquinas onde seus **Pods** (containers) rodam de fato, com o agente `kubelet` e um *Container Runtime* (`containerd`).
* **Deployment:** arquivo onde você declara qual imagem usar, quantas cópias (`replicas`) manter e como checar a saúde (`readinessProbe` / `livenessProbe`).
* **Service:** endereço fixo dentro do cluster para distribuir o tráfego entre os Pods (mesmo quando eles reiniciam e mudam de IP).

> Você também pode abrir a lição visual interativa criada durante os estudos em `docs/lessons/kubernetes-cluster/lesson.html`.

---

## Estrutura de pastas

```text
api/
├── backend/                     # API REST em Elysia + TypeScript (Bun)
│   ├── src/
│   │   ├── data/tasks.ts        # Lista de tarefas em memória
│   │   ├── routes/tasks.ts      # Rotas do CRUD (/tasks)
│   │   ├── types/task.ts        # Interface Task
│   │   └── index.ts             # Servidor Elysia, CORS, /health e /crash
│   ├── Dockerfile
│   └── .dockerignore
├── frontend/                    # Interface em React + TypeScript (Vite)
│   ├── src/
│   │   ├── services/api.ts      # Chamadas fetch para o backend
│   │   ├── types/task.ts        # Interface Task
│   │   ├── App.tsx              # Tela principal do CRUD
│   │   ├── index.css
│   │   └── main.tsx
│   ├── Dockerfile               # Build com Bun + servidor Nginx
│   └── .dockerignore
├── k8s/                         # Manifestos do Kubernetes
│   ├── backend.yaml             # Deployment (2 réplicas) + Service (porta 3000)
│   └── frontend.yaml            # Deployment (1 réplica) + Service (porta 8080 -> 80)
└── docs/                        # Lição HTML e arquivos da skill lesson
```

---

## Endpoints da API (`backend`)

* `GET /` — Mensagem simples confirmando que a API está no ar.
* `GET /health` — Health check (`{ "status": "ok" }`) usado pelas *probes* do Kubernetes.
* `GET /crash` — Rota de teste que chama `process.exit(1)` para simular uma falha fatal e observar o Kubernetes reiniciando o Pod.
* `GET /tasks` — Lista todas as tarefas.
* `POST /tasks` — Cria uma tarefa (`{ "title": "..." }`).
* `PATCH /tasks/:id` — Atualiza `title` e/ou `done` de uma tarefa.
* `DELETE /tasks/:id` — Remove uma tarefa.

---

## 1. Como rodar localmente (sem Docker / sem Kubernetes)

Abra dois terminais:

**Terminal 1 — Backend (porta `3000`):**
```bash
cd backend
bun install
bun run dev
```

**Terminal 2 — Frontend (porta `5173`):**
```bash
cd frontend
bun install
bun run dev
```

Acesse `http://localhost:5173`.

---

## 2. Como construir e testar com Docker

Na raiz do projeto (`api/`):

```bash
docker build -t tarefas-backend:1.0 ./backend
docker build -t tarefas-frontend:1.0 ./frontend
```

Para testar os containers direto no Docker:
```bash
docker run --rm -p 3000:3000 tarefas-backend:1.0
docker run --rm -p 8080:80 tarefas-frontend:1.0
```

> **Importante:** antes de usar `kubectl port-forward` nas portas `3000` e `8080`, lembre de parar esses containers de teste (`Ctrl + C` ou `docker stop <ID>`).

---

## 3. Como subir no Kubernetes local (Kind + `kubectl`)

### Pré-requisitos (Ubuntu `x86_64`)

* **Docker** instalado e rodando.
* **`kubectl`**:
  ```bash
  curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
  sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
  rm kubectl
  ```
* **`kind`**:
  ```bash
  curl -Lo ./kind https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-amd64
  chmod +x ./kind
  sudo mv ./kind /usr/local/bin/kind
  ```

### Subir o cluster e carregar as imagens

1. Criar o cluster:
   ```bash
   kind create cluster --name meu-cluster
   kubectl get nodes
   ```
2. Carregar as imagens locais para dentro do Kind:
   ```bash
   kind load docker-image tarefas-backend:1.0 --name meu-cluster
   kind load docker-image tarefas-frontend:1.0 --name meu-cluster
   ```
3. Aplicar os manifestos do Kubernetes:
   ```bash
   kubectl apply -f k8s/
   ```
4. Conferir os Pods e Services:
   ```bash
   kubectl get pods
   kubectl get services
   ```
5. Expor as portas na sua máquina (em dois terminais):
   ```bash
   kubectl port-forward service/backend-service 3000:3000
   ```
   ```bash
   kubectl port-forward service/frontend-service 8080:8080
   ```

Acesse `http://localhost:8080` no navegador.

---

## 4. Comandos úteis para testar o Kubernetes na prática

### Acompanhar Pods em tempo real
```bash
kubectl get pods -w
```

### Simular queda de processo (vendo `RESTARTS` subir no mesmo Pod)
Com o `port-forward` do backend ativo e `kubectl get pods -w` aberto em outro terminal:
```bash
curl http://localhost:3000/crash
```
O container fecha com erro e o `kubelet` reinicia automaticamente o container dentro do mesmo Pod (`RESTARTS` sobe de `0` para `1`).

### Simular queda de um Pod inteiro (*Self-Healing*)
```bash
kubectl delete pod <NOME_DO_POD_BACKEND>
```
O Kubernetes cria imediatamente um novo Pod para manter `replicas: 2`.

### Escalar réplicas do backend
```bash
kubectl scale deployment tarefas-backend --replicas=4
kubectl get pods
```
Para voltar para 2 réplicas:
```bash
kubectl scale deployment tarefas-backend --replicas=2
```

### Ver logs de um Pod
```bash
kubectl logs <NOME_DO_POD>
```

### Atualizar o cluster depois de alterar código
```bash
docker build -t tarefas-backend:1.0 ./backend
kind load docker-image tarefas-backend:1.0 --name meu-cluster
kubectl rollout restart deployment tarefas-backend
kubectl rollout status deployment tarefas-backend
```

---

## 5. Limpeza

* Remover apenas a aplicação mantendo o cluster:
  ```bash
  kubectl delete -f k8s/
  ```
* Apagar o cluster Kind inteiro:
  ```bash
  kind delete cluster --name meu-cluster
  ```

---

## 6. Relatório de Aprendizado: o que aprendi e por que é essencial

### O que eu aprendi na prática

1. **Arquitetura desacoplada (Backend + Frontend):** construí uma API REST em **Elysia + TypeScript** separada de uma interface em **React + TypeScript**, já configurando CORS e uma rota `/health` voltada para monitoramento.
2. **Containerização com Docker:** transformei cada parte em uma imagem isolada e portável (`Dockerfile` e `.dockerignore`), usando *multi-stage build* no frontend para compilar com Bun e servir apenas os arquivos estáticos em um Nginx leve.
3. **Como um Cluster Kubernetes funciona de verdade:** entendi a divisão entre **Control Plane** (`kube-apiserver`, `etcd`, `kube-controller-manager`, `kube-scheduler`) e **Worker Nodes** (`kubelet`, *Container Runtime*, `Pods`), sabendo exatamente onde ficam os servidores e onde a minha aplicação roda.
4. **Infraestrutura declarativa (YAML):** aprendi a declarar o estado desejado com **Deployment** (réplicas, `readinessProbe` e `livenessProbe`) e **Service** (endereço estável para os Pods).
5. **Operação e resiliência ao vivo:** subi um cluster local com **Kind**, carreguei minhas imagens locais, usei `kubectl port-forward`, acompanhei eventos em tempo real (`kubectl get pods -w`), escalei réplicas (`kubectl scale`), fiz `rollout restart` e validei o *self-healing* na prática — tanto deletando Pods quanto simulando falha fatal de processo (`/crash`).

### Por que isso é essencial

* **Fim do "na minha máquina funciona":** o mesmo container que validei localmente roda de forma previsível em qualquer ambiente ou provedor de nuvem (como AWS EKS, Google GKE ou Azure AKS).
* **Resiliência automática (Self-Healing):** falhas acontecem em produção (estouro de memória, exceções não tratadas, queda de servidor). Em vez de o sistema ficar fora do ar esperando alguém reiniciar na mão, o Kubernetes detecta o erro via *probes* ou queda de processo e recupera o serviço em segundos.
* **Escala e atualização sem dor:** consigo aumentar a capacidade da aplicação com um comando (ou automaticamente por uso de CPU/memória) e publicar novas versões gradualmente (*rolling update*) sem derrubar os usuários que já estão usando o sistema.
* **Base sólida para Cloud e DevOps:** entender na prática a relação entre aplicação → container → Pod → Deployment → Service → Cluster me dá o alicerce para trabalhar com arquiteturas modernas de microsserviços e nuvem.

