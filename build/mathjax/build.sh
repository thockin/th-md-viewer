#!/bin/bash
set -e

# set current working directory to directory of the shell script
cd "$(dirname "$0")"

# before
npm ci --no-audit --no-fund

# copy
mkdir -p ../../vendor/mathjax/ui
mkdir -p ../../vendor/mathjax/extensions
mkdir -p ../../vendor/mathjax/fonts
mkdir -p ../../vendor/mathjax/dynamic

# tex-mml-chtml.js
cp node_modules/mathjax/tex-mml-chtml.js ../../vendor/mathjax/

# ui/safe.js
cp node_modules/mathjax/ui/safe.js ../../vendor/mathjax/ui/

# extensions/
cp node_modules/mathjax/input/tex/extensions/*.js ../../vendor/mathjax/extensions/

# fonts/ (MathJax v4 NewCM woff2 + dynamic tables)
cp node_modules/@mathjax/mathjax-newcm-font/chtml/woff2/*.woff2 ../../vendor/mathjax/fonts/
cp node_modules/@mathjax/mathjax-newcm-font/chtml/dynamic/*.js ../../vendor/mathjax/dynamic/

# remove webpack's `new Function("return this")()` fallback for strict MV3 CSP
node fix-csp-issue.js ../../vendor/mathjax

# after
rm -rf node_modules/
