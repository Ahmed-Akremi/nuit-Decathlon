//! DECATHLON SMART TWIN — backend API.
//!
//! Routes (all JSON):
//! - `GET  /api/health`
//! - `GET  /api/products`
//! - `GET  /api/products/{id}`
//! - `GET  /api/products/{id}/reviews?level=&use=&topic=&sort=smart|recent|critical`
//! - `GET  /api/products/{id}/size?height=&inseam=&shoe=`
//! - `GET  /api/products/{id}/workshop`
//! - `POST /api/bookings`  `{ productId, serviceId, store, slot }`
//! - `GET  /api/bookings`
//!
//! Any other path serves the built front end (`dist/`), when configured.

pub mod catalog;
pub mod engine;

use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::{IntoResponse, Response},
    routing::get,
    Json, Router,
};
use catalog::Catalog;
use engine::Visitor;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{
    path::PathBuf,
    sync::{Arc, Mutex},
};
use tower_http::{
    cors::CorsLayer,
    services::{ServeDir, ServeFile},
};

#[derive(Clone)]
pub struct AppState {
    pub catalog: Arc<Catalog>,
    pub bookings: Arc<Mutex<Vec<Booking>>>,
}

impl AppState {
    pub fn new(catalog: Catalog) -> Self {
        Self { catalog: Arc::new(catalog), bookings: Arc::new(Mutex::new(Vec::new())) }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Booking {
    pub product_id: String,
    pub service_id: String,
    pub store: String,
    /// ISO date-time chosen by the customer, e.g. `2026-12-05T09:00`.
    pub slot: String,
}

#[derive(Debug)]
pub enum ApiError {
    NotFound(String),
    BadRequest(String),
    Conflict(String),
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            ApiError::NotFound(m) => (StatusCode::NOT_FOUND, m),
            ApiError::BadRequest(m) => (StatusCode::BAD_REQUEST, m),
            ApiError::Conflict(m) => (StatusCode::CONFLICT, m),
        };
        (status, Json(json!({ "error": message }))).into_response()
    }
}

type ApiResult<T> = Result<Json<T>, ApiError>;

fn find<'a>(state: &'a AppState, id: &str) -> Result<&'a catalog::Product, ApiError> {
    state.catalog.product(id).ok_or_else(|| ApiError::NotFound(format!("unknown product '{id}'")))
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({ "status": "ok", "service": "smart-twin-api", "version": env!("CARGO_PKG_VERSION") }))
}

async fn list_products(State(state): State<AppState>) -> Json<serde_json::Value> {
    let items: Vec<_> = state
        .catalog
        .products
        .iter()
        .map(|p| {
            json!({
                "id": p.id, "name": p.name, "type": p.kind, "complexity": p.complexity, "price": p.price,
                "reviewCount": state.catalog.reviews_for(&p.id).len(),
            })
        })
        .collect();
    Json(json!({ "products": items }))
}

async fn get_product(State(state): State<AppState>, Path(id): Path<String>) -> ApiResult<catalog::Product> {
    Ok(Json(find(&state, &id)?.clone()))
}

#[derive(Debug, Deserialize, Default)]
pub struct ReviewQuery {
    pub level: Option<String>,
    #[serde(rename = "use")]
    pub usage: Option<String>,
    pub topic: Option<String>,
    pub sort: Option<String>,
}

async fn product_reviews(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<ReviewQuery>,
) -> ApiResult<serde_json::Value> {
    find(&state, &id)?;
    if let Some(level) = q.level.as_deref() {
        if !["beginner", "expert"].contains(&level) {
            return Err(ApiError::BadRequest("level must be 'beginner' or 'expert'".into()));
        }
    }
    let reviews = state.catalog.reviews_for(&id);
    let visitor = Visitor { level: q.level.as_deref(), usage: q.usage.as_deref(), topic: q.topic.as_deref() };
    let mut ranked = engine::rank(reviews, &visitor);
    match q.sort.as_deref().unwrap_or("smart") {
        "smart" => {}
        "recent" => ranked.sort_by(|a, b| b.analysed.review.date.cmp(&a.analysed.review.date)),
        "critical" => ranked.sort_by_key(|r| r.analysed.review.rating),
        other => return Err(ApiError::BadRequest(format!("unknown sort '{other}'"))),
    }
    Ok(Json(json!({ "summary": engine::summarise(reviews), "reviews": ranked })))
}

#[derive(Debug, Deserialize)]
pub struct SizeQuery {
    pub height: Option<f64>,
    pub inseam: Option<f64>,
    pub shoe: Option<f64>,
}

async fn product_size(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<SizeQuery>,
) -> ApiResult<engine::SizeAdvice> {
    let product = find(&state, &id)?;
    let height = q.height.unwrap_or(178.0);
    let inseam = q.inseam.unwrap_or(82.0);
    let shoe = q.shoe.unwrap_or(42.0);
    if !(100.0..=230.0).contains(&height) || !(50.0..=120.0).contains(&inseam) || !(30.0..=55.0).contains(&shoe) {
        return Err(ApiError::BadRequest("height 100–230 cm, inseam 50–120 cm, shoe 30–55".into()));
    }
    Ok(Json(engine::recommend_size(product, height, inseam, shoe)))
}

async fn product_workshop(State(state): State<AppState>, Path(id): Path<String>) -> ApiResult<serde_json::Value> {
    let product = find(&state, &id)?;
    let workshop = product.workshop.as_ref().ok_or_else(|| ApiError::NotFound(format!("'{id}' has no workshop service")))?;
    let taken: Vec<Booking> = state.bookings.lock().unwrap().iter().filter(|b| b.product_id == id).cloned().collect();
    Ok(Json(json!({ "services": workshop.services, "stores": workshop.stores, "taken": taken })))
}

fn valid_slot(slot: &str) -> bool {
    // YYYY-MM-DDTHH:MM
    let (date, time) = match slot.split_once('T') {
        Some(parts) => parts,
        None => return false,
    };
    let time_ok = time.len() >= 5
        && time[..2].parse::<u8>().map_or(false, |h| h < 24)
        && &time[2..3] == ":"
        && time[3..5].parse::<u8>().map_or(false, |m| m < 60);
    engine::days_from_iso(date).is_some() && time_ok
}

async fn create_booking(State(state): State<AppState>, Json(booking): Json<Booking>) -> Result<(StatusCode, Json<Booking>), ApiError> {
    let product = find(&state, &booking.product_id)?;
    let workshop = product
        .workshop
        .as_ref()
        .ok_or_else(|| ApiError::BadRequest(format!("'{}' has no workshop service", booking.product_id)))?;
    if !workshop.services.iter().any(|s| s.id == booking.service_id) {
        return Err(ApiError::BadRequest(format!("unknown service '{}'", booking.service_id)));
    }
    if !workshop.stores.iter().any(|s| s.name == booking.store) {
        return Err(ApiError::BadRequest(format!("unknown store '{}'", booking.store)));
    }
    if !valid_slot(&booking.slot) {
        return Err(ApiError::BadRequest("slot must look like 2026-12-05T09:00".into()));
    }
    let mut bookings = state.bookings.lock().unwrap();
    if bookings.iter().any(|b| b.store == booking.store && b.slot == booking.slot) {
        return Err(ApiError::Conflict("this slot is already booked".into()));
    }
    bookings.push(booking.clone());
    Ok((StatusCode::CREATED, Json(booking)))
}

async fn list_bookings(State(state): State<AppState>) -> Json<serde_json::Value> {
    Json(json!({ "bookings": *state.bookings.lock().unwrap() }))
}

/// API router (no static files): what the tests exercise.
pub fn api_router(state: AppState) -> Router {
    Router::new()
        .route("/api/health", get(health))
        .route("/api/products", get(list_products))
        .route("/api/products/{id}", get(get_product))
        .route("/api/products/{id}/reviews", get(product_reviews))
        .route("/api/products/{id}/size", get(product_size))
        .route("/api/products/{id}/workshop", get(product_workshop))
        .route("/api/bookings", get(list_bookings).post(create_booking))
        .with_state(state)
}

/// Full app: API + built front end with SPA fallback to `index.html`.
pub fn app(state: AppState, static_dir: Option<PathBuf>) -> Router {
    let router = api_router(state).layer(CorsLayer::permissive());
    match static_dir {
        Some(dir) if dir.join("index.html").exists() => {
            let index = dir.join("index.html");
            router.fallback_service(ServeDir::new(dir).fallback(ServeFile::new(index)))
        }
        _ => router,
    }
}
