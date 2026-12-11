#!/bin/bash
set -e

# set current working directory to directory of the shell script
cd "$(dirname "$0")"

# before
npm ci --no-audit --no-fund

# copy
cp node_modules/dompurify/dist/purify.min.js ../../vendor/purify.min.js

# after
rm -rf node_modules/
