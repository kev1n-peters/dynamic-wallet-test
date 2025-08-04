#!/bin/bash

# Create Kubernetes Secret from .env file
# This script should be run whenever .env changes

if [ ! -f .env ]; then
    echo "Error: .env file not found"
    exit 1
fi

# Delete existing secret if it exists (ignore errors)
kubectl delete secret nextapp-env 2>/dev/null || true

# Create secret from .env file
kubectl create secret generic nextapp-env --from-env-file=.env

echo "Secret 'nextapp-env' created successfully from .env file"