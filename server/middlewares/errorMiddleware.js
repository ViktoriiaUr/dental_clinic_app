function errorMiddleware(err, req, res, next) {
    console.error("Error:", err);

    const status = err.status || 500;

    const response = {
        message: err.message || "Internal server error"
    };

    if (process.env.NODE_ENV === "development") {
        response.stack = err.stack;
    }

    return res.status(status).json(response);
}

module.exports = errorMiddleware;