# Threadz backend services

- Firebase Authentication + Firestore remain the current production identity, catalogue and order data layer.
- Python FastAPI (`python-api/`) provides a starter recommendation endpoint. Run `uvicorn main:app --reload --port 8000` from that directory.
- Java 21 / Spring Boot (`java-api/`) provides a separate API service foundation and health endpoint. Run `mvn spring-boot:run` from that directory.

These Python and Java services are source-ready foundations, not yet connected to production Firestore or deployed. Configure HTTPS service URLs, Firebase ID-token verification and server credentials before enabling them in production. Never put Firebase Admin service-account secrets in frontend code.
