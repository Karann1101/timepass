from fastapi import APIRouter
from app.api.v1.endpoints import auth, users

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(users.router)

# Phase 2+ — uncomment as you build each module:
# from app.api.v1.endpoints import courses
# api_router.include_router(courses.router)
# from app.api.v1.endpoints import enrollments
# api_router.include_router(enrollments.router)
# from app.api.v1.endpoints import assessments
# api_router.include_router(assessments.router)
# from app.api.v1.endpoints import reports
# api_router.include_router(reports.router)