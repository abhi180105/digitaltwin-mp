"""Custom exceptions and error handlers for the Digital Twin API."""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from pydantic import ValidationError


class DigitalTwinException(Exception):
    """Base exception for Digital Twin API errors."""

    def __init__(self, code: str, message: str, status_code: int = 500):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class DeviceNotFoundError(DigitalTwinException):
    """Raised when a device is not found."""

    def __init__(self, device_id: str):
        super().__init__(
            code="DEVICE_NOT_FOUND",
            message=f"Device '{device_id}' not found",
            status_code=404
        )


class InvalidScenarioError(DigitalTwinException):
    """Raised when an invalid attack scenario is requested."""

    def __init__(self, scenario: str, available: list):
        super().__init__(
            code="INVALID_SCENARIO",
            message=f"Unknown scenario '{scenario}'. Available: {available}",
            status_code=400
        )


class InvalidDeviceError(DigitalTwinException):
    """Raised when an invalid device is specified for simulation."""

    def __init__(self, device_id: str):
        super().__init__(
            code="INVALID_DEVICE",
            message=f"Device '{device_id}' is not a valid target for simulation",
            status_code=400
        )


class ModelNotFoundError(DigitalTwinException):
    """Raised when ML model artifacts are not found."""

    def __init__(self, message: str = "Model artifacts not found. Run training pipeline first."):
        super().__init__(
            code="MODEL_NOT_FOUND",
            message=message,
            status_code=503
        )


class InvalidInputError(DigitalTwinException):
    """Raised when input validation fails."""

    def __init__(self, message: str):
        super().__init__(
            code="INVALID_INPUT",
            message=message,
            status_code=422
        )


def register_exception_handlers(app: FastAPI) -> None:
    """Register custom exception handlers with the FastAPI app."""

    @app.exception_handler(DigitalTwinException)
    async def digital_twin_exception_handler(request: Request, exc: DigitalTwinException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message
                }
            }
        )

    @app.exception_handler(ValidationError)
    async def validation_exception_handler(request: Request, exc: ValidationError):
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Request validation failed",
                    "details": exc.errors()
                }
            }
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception):
        # Log the full exception for debugging
        import logging
        logging.exception("Unhandled exception occurred")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected error occurred"
                }
            }
        )