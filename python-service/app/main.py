from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.pricing import router as pricing_router
from app.api.search import router as search_router

app = FastAPI(
    title="TripSphere Pricing, Search & Analytics Service",
    description="High-performance domain processing service for seasonal rate pricing, tax calculation, multi-factor recommendation ranking, and travel market analytics.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pricing_router, prefix="/api/v1")
app.include_router(search_router, prefix="/api/v1")

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "tripsphere-python-engine",
        "version": "1.0.0"
    }
