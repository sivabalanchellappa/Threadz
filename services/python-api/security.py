from typing import Annotated, Any

import firebase_admin
from fastapi import Depends, Header, HTTPException, status
from firebase_admin import auth, credentials, firestore

from config import get_settings


def _firebase_app() -> firebase_admin.App:
    try:
        return firebase_admin.get_app()
    except ValueError:
        settings = get_settings()
        return firebase_admin.initialize_app(
            credentials.ApplicationDefault(), {"projectId": settings.firebase_project_id}
        )


def firestore_client():
    return firestore.client(app=_firebase_app())


def require_user(authorization: Annotated[str | None, Header()] = None) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Bearer token required")
    try:
        return auth.verify_id_token(authorization.split(" ", 1)[1].strip(), app=_firebase_app(), check_revoked=True)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired Firebase ID token") from exc


def require_admin(user: Annotated[dict[str, Any], Depends(require_user)]) -> dict[str, Any]:
    profile = firestore_client().collection("users").document(user["uid"]).get()
    if not profile.exists or (profile.to_dict() or {}).get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required")
    return user
