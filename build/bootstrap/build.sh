#!/bin/bash
set -e

# set current working directory to directory of the shell script
cd "$(dirname "$0")"

# before
npm ci --no-audit --no-fund

# copy
cp node_modules/bootstrap/dist/css/bootstrap.min.css ../../vendor/bootstrap.min.css

# after
rm -rf node_modules/
