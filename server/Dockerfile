FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --system --uid 10001 --no-create-home easydigest

COPY main.py hosted_auth.py hosted_data.py analytics.py performance.py web.py reviewer_model.py google_oauth.py ./
USER easydigest

EXPOSE 8080
CMD ["python", "main.py", "--hosted"]
