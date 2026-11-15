# CPU image. /health reports cuda: false and version 0.2.0-cpu-points.
# Photos still train into a soft splat. COLMAP and gsplat are not in this image.
# A GPU box should follow the CUDA recipe in README.md instead of this file.
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt main.py train.py ./
RUN pip install --no-cache-dir -r requirements.txt

ENV WORK_ROOT=/tmp/splatsearch-jobs
ENV WORKER_TOKEN=
EXPOSE 8091
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8091"]
