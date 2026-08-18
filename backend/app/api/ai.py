from fastapi import APIRouter
from app.schemas.schemas import AIReviewRequest, AIReviewResponse
from app.ai.reviewer import generate_ai_review

router = APIRouter(prefix="/ai", tags=["AI"])

@router.post("/review", response_model=AIReviewResponse)
def get_ai_review(req: AIReviewRequest):
    return generate_ai_review(req)
