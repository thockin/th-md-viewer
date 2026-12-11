#!/bin/bash
set -e

# set current working directory to directory of the shell script
cd "$(dirname "$0")"

# before
npm ci --no-audit --no-fund

# copy
cp node_modules/mithril/mithril.min.js ../../vendor/mithril.min.js

# after
rm -rf node_modules/
