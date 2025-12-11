#!/bin/bash

MODEL_FILE="$HOME/ollama-setup/models.txt"

if [ ! -f "$MODEL_FILE" ]; then
  echo "models.txt not found."
  exit 1
fi

echo "Installing models from $MODEL_FILE..."

while IFS= read -r model; do
  [[ -z "$model" ]] && continue
  echo "Pulling $model ..."
  ollama pull "$model"
done < "$MODEL_FILE"

echo "All models installed."
