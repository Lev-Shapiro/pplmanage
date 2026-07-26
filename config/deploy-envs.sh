#!/bin/sh
set -eu

KEY_PATH="${EC2_KEY_PATH:-/Users/levshapiro/.ssh/dopus.pem}"
EC2_USER="${EC2_USER:-ec2-user}"
EC2_PUBLIC_IP="${EC2_PUBLIC_IP:-44.219.162.33}"
REMOTE_PATH="/home/ec2-user"

SERVER_LOCAL="./server/.env"
CLIENT_LOCAL="./client/.env"

python3 ./config/build-envs.py prod
sh ./config/save-envs.sh prod

scp -i "$KEY_PATH" "$SERVER_LOCAL" "$EC2_USER@$EC2_PUBLIC_IP:$REMOTE_PATH/api/.env"
scp -i "$KEY_PATH" "$CLIENT_LOCAL" "$EC2_USER@$EC2_PUBLIC_IP:$REMOTE_PATH/web/.env"
ssh -i "$KEY_PATH" "$EC2_USER@$EC2_PUBLIC_IP" "chmod 600 $REMOTE_PATH/api/.env $REMOTE_PATH/web/.env"

echo "✅ Envs deployed."
