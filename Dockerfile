FROM python:3.10-slim
WORKDIR /app

# 安装依赖
# 假设 requirements.txt 在 web/backend 下
COPY web/backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 复制后端代码到镜像内指定的 /app/web/backend 路径
COPY web/backend /app/web/backend

# 复制编译好的二进制文件到镜像内指定的 /app/build 路径
# 根据你的截图，路径应该是 TrivialDB-master/build/build
COPY TrivialDB-master/build/build /app/build

# 设置程序寻找二进制文件的环境变量
ENV TRIVIAL_BIN=/app/build/trivial_db

EXPOSE 8000

# 启动命令：指定工作目录并在该目录下启动 uvicorn
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000", "--app-dir", "/app/web/backend"]