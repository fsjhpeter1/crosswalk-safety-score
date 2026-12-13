#!/usr/bin/env node
// Usage: node examples/cli.mjs crosswalk traffic-light person car:0.9
//        node examples/cli.mjs crosswalk traffic-light --json
import { runCliExample } from '../src/index.js';
console.log(runCliExample(process.argv.slice(2)));
