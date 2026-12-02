from typing import Literal
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Threadz Python Services", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://threadz-kappa.vercel.app", "http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

class RecommendationRequest(BaseModel):
    category: str = "All"
    budget: int = Field(default=5000, ge=0, le=1000000)
    audience: Literal["Men", "Women", "Kids", "All"] = "All"

class Recommendation(BaseModel):
    title: str
    reason: str
    category: str

@app.get("/health")
def health():
    return {"service": "threadz-python", "status": "ok"}

@app.post("/recommendations", response_model=list[Recommendation])
def recommendations(payload: RecommendationRequest):
    picks = [
        Recommendation(title="Everyday Utility Overshirt", reason="An easy layer within your selected budget.", category="Men"),
        Recommendation(title="Blush Embroidered Kurta Set", reason="A versatile festive-to-everyday option.", category="Women"),
        Recommendation(title="Little Playday Co-ord Set", reason="Comfort-first styling for little adventures.", category="Kids"),
    ]
    return [item for item in picks if payload.audience == "All" or item.category == payload.audience][:3]
