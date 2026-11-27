# Desplegar BCN Live gratis

- **Frontend:** Vercel (plan Hobby).
- **Backend completo** (Laravel, Reverb, scheduler, Postgres, Redis, Valhalla): un servidor de Oracle Cloud Always Free.
- **HTTPS:** Caddy con certificado automático.

Coste: 0 €/mes.

## 1. Crear la máquina en Oracle Cloud

1. Crea la cuenta en <https://www.oracle.com/cloud/free/>. Piden tarjeta para verificar, pero no cobran mientras uses solo recursos *Always Free*.
   - Elige bien la **región de inicio**, porque no se puede cambiar. Madrid o Frankfurt van bien.
2. Ve a **Compute → Instances → Create instance** y rellena:
   - **Image:** Canonical Ubuntu 24.04 (la versión *aarch64*).
   - **Shape:** *Ampere* → `VM.Standard.A1.Flex`, con **2 OCPU y 12 GB** de memoria. Es gratis hasta 4 OCPU y 24 GB.
   - **Networking:** deja la VCN por defecto y marca *Assign a public IPv4 address*.
   - **SSH keys:** sube tu clave pública (`~/.ssh/id_ed25519.pub`). Si no tienes, créala con `ssh-keygen -t ed25519`.
   - Si sale *Out of capacity*, prueba otro *Availability domain* o vuelve a intentarlo más tarde.
3. Abre los puertos 80 y 443 en Oracle:
   - Entra en la instancia → *Subnet* → *Security List* → *Add Ingress Rules*.
   - Pon Source `0.0.0.0/0`, protocolo TCP y puertos `80,443`.
4. Apunta la **IP pública** de la instancia.

## 2. Preparar el servidor

```bash
ssh ubuntu@IP_PUBLICA
```

Una vez dentro:

```bash
# La imagen de Ubuntu de Oracle trae iptables cerrado: abre 80 y 443
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

# Docker desde los repos de Ubuntu
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker ubuntu && newgrp docker

git clone https://github.com/rogergongas8/BcnMap.git && cd BcnMap
cp deploy/.env.example deploy/.env
```

## 3. Configurar y arrancar

Edita `deploy/.env` con `nano deploy/.env`:

- `BACKEND_DOMAIN`: la IP con guiones más `.sslip.io`. Por ejemplo, para la IP `141.145.12.34` sería `141-145-12-34.sslip.io`.
- `FRONTEND_URL`: la URL de Vercel del paso 4. Hasta tenerla, deja la del ejemplo.
- `DB_PASSWORD`, `REVERB_APP_KEY` y `REVERB_APP_SECRET`: genera cada una con `openssl rand -hex 24`.
- Tus claves de Groq, OpenWeather, AQICN y TMB.

Después:

```bash
# APP_KEY: genera la clave y pégala en deploy/.env
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env run --rm backend php artisan key:generate --show

docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

El primer arranque tarda unos 10 minutos: compila las imágenes y Valhalla construye las teselas de Barcelona.

Para comprobar que va:

```bash
curl https://TU_DOMINIO.sslip.io/api/v1/weather
docker compose -f deploy/docker-compose.prod.yml logs -f backend valhalla
```

## 4. Frontend en Vercel

Importa el repo en Vercel con **Root Directory `frontend`** y estas variables de entorno:

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://TU_DOMINIO.sslip.io` |
| `VITE_REVERB_HOST` | `TU_DOMINIO.sslip.io` |
| `VITE_REVERB_PORT` | `443` |
| `VITE_REVERB_SCHEME` | `https` |
| `VITE_REVERB_APP_KEY` | el mismo valor que `REVERB_APP_KEY` |

Por último, pon la URL final de Vercel en `FRONTEND_URL` y reinicia:

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d
```

## Actualizar

```bash
cd ~/BcnMap && git pull
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```
