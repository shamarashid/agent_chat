const path = require('path');

module.exports = {
  mode: 'development', // or 'production' for optimized output
  entry: './components/main.ts', // Your main TypeScript entry file
  output: {
    filename: 'agent_chat_bkend.js', // The name of your bundled JavaScript file
    path: path.resolve(__dirname, 'js'), // Output directory for the bundle
  },
  resolve: {
    extensions: ['.ts', '.js'], // Allow Webpack to resolve .ts and .js extensions
  },
  module: {
    rules: [
      {
        test: /\.ts$/, // Apply this rule to files ending with .ts
        loader: 'ts-loader', // Use ts-loader to transpile TypeScript
        exclude: /node_modules/, // Exclude node_modules from transpilation
      },
    ],
  },
  devtool: 'inline-source-map', // For easier debugging in development
};