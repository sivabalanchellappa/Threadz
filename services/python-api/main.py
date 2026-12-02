from typing import Annotated, Any

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from google.cloud.firestore import SERVER_TIMESTAMP
from pydantic import BaseModel, Field

from config import get_settings
from security import firestore_client, require_admin, require_user

settings = get_settings()
app = FastAPI(title="THREADZ API", version="1.1.0", description="Authenticated services for the THREADZ fashion platform")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True,
                   allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
                   allow_headers=["Authorization", "Content-Type"])

class ProductInput(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    category: str = Field(min_length=2, max_length=60)
    description: str = Field(default="", max_length=4000)
    price: int = Field(gt=0, le=10_000_000)
    salePrice: int | None = Field(default=None, gt=0, le=10_000_000)
    stock: int = Field(default=0, ge=0, le=1_000_000)
    image: str = Field(default="", max_length=2048)
    sizes: list[str] = Field(default_factory=list, max_length=30)
    colors: list[str] = Field(default_factory=list, max_length=30)
    active: bool = True

@app.get("/health")
def health():
    return {"service": "threadz-api", "status": "ok", "environment": settings.environment}

@app.get("/v1/me")
def me(user: Annotated[dict[str, Any], Depends(require_user)]):
    return {"uid": user["uid"], "email": user.get("email"), "email_verified": user.get("email_verified", False)}

@app.get("/v1/products")
def list_products(category: str | None = None, limit: int = Query(default=24, ge=1, le=100)):
    query = firestore_client().collection("products").where("active", "==", True)
    if category:
        query = query.where("category", "==", category)
    return [{"id": doc.id, **(doc.to_dict() or {})} for doc in query.limit(limit).stream()]

@app.post("/v1/admin/products", status_code=201)
def create_product(payload: ProductInput, _: Annotated[dict[str, Any], Depends(require_admin)]):
    ref = firestore_client().collection("products").document()
    ref.set({**payload.model_dump(), "createdAt": SERVER_TIMESTAMP, "updatedAt": SERVER_TIMESTAMP})
    return {"id": ref.id, "message": "Product created"}

@app.patch("/v1/admin/products/{product_id}")
def update_product(product_id: str, payload: ProductInput, _: Annotated[dict[str, Any], Depends(require_admin)]):
    ref = firestore_client().collection("products").document(product_id)
    if not ref.get().exists:
        raise HTTPException(status_code=404, detail="Product not found")
    ref.update({**payload.model_dump(), "updatedAt": SERVER_TIMESTAMP})
    return {"id": product_id, "message": "Product updated"}

@app.delete("/v1/admin/products/{product_id}", status_code=204)
def delete_product(product_id: str, _: Annotated[dict[str, Any], Depends(require_admin)]):
    ref = firestore_client().collection("products").document(product_id)
    if not ref.get().exists:
        raise HTTPException(status_code=404, detail="Product not found")
    ref.delete()

@app.get("/v1/admin/orders")
def admin_orders(_: Annotated[dict[str, Any], Depends(require_admin)], limit: int = Query(default=50, ge=1, le=200)):
    docs = firestore_client().collection("orders").order_by("createdAt", direction="DESCENDING").limit(limit).stream()
    return [{"id": doc.id, **(doc.to_dict() or {})} for doc in docs]
