#!/bin/bash
set -e

curl -fsS http://localhost:3000/health/ready > /dev/null 2>&1 || exit 1
