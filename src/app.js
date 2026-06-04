const express = require("express");

const app = express();
const PORT = 3000;

app.get("/", (req, res) => {
  res.send("AI 自动记账 App 后端启动成功！");
});

app.listen(PORT, () => {
  console.log(`服务器已启动：http://localhost:${PORT}`);
});