
import common from '@rollup/plugin-commonjs'
import resolve from '@rollup/plugin-node-resolve'
import node from 'rollup-plugin-polyfill-node'


export default {
  context: 'globalThis',
  moduleContext: {id: 'globalThis'},

  plugins: [
    common(),
    resolve(),
    node(),
  ],

  output: {
    format: 'iife',
    name: 'marked',
  },
}
