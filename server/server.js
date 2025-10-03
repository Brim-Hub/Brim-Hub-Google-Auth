const http = require('http');
const express = require('express');
const app = express();
const server = http.createServer(app);
require('dotenv').config({ path: '../.env' });


const PORT = process.env.PORT || 8000;

server.listen(PORT,()=>{
    console.log(`Server Running on http://localhost:${PORT}`);
});