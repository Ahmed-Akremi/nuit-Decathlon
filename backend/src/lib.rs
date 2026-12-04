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
//! - `GET  /api/ai/status`
//! - `GET  /api/products/{id}/ai/review-summary?level=&use=`  (Claude, rules as fallback)
//! - `GET  /api/products/{id}/ai/explain?level=beginner|expert` (Claude, rules as fallback)
//!
//! Any other path serves the built front end (`dist/`), when configured.

pub mod ai;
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
    collections::HashMap,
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
    pub claude: Arc<ai::ClaudeClient>,
    /// Claude answers, keyed by task + product + visitor, so a page reload costs nothing.
    pub ai_cache: Arc<Mutex<HashMap<String, serde_json::Value>>>,
}

impl AppState {
    /// Without an LLM: the AI routes answer with the rule engine.
    pub fn new(catalog: Catalog) -> Self {
        Self::with_claude(catalog, ai::ClaudeClient::disabled())
    }

    pub fn with_claude(catalog: Catalog, claude: ai::ClaudeClient) -> Self {
        Self {
            catalog: Arc::new(catalog),
            bookings: Arc::new(Mutex::new(Vec::new())),
            claude: Arc::new(claude),
            ai_cache: Arc::new(Mutex::new(HashMap::new())),
        }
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

#[derive(Debug, Deserialize, Default)]
pub struct AiQuery {
    pub level: Option<String>,
    #[serde(rename = "use")]
    pub usage: Option<String>,
}

fn level_of(q: &AiQuery) -> Result<String, ApiError> {
    let level = q.level.clone().unwrap_or_else(|| "beginner".into());
    if !["beginner", "expert"].contains(&level.as_str()) {
        return Err(ApiError::BadRequest("level must be 'beginner' or 'expert'".into()));
    }
    Ok(level)
}

async fn ai_status(State(state): State<AppState>) -> Json<serde_json::Value> {
    Json(json!({ "enabled": state.claude.enabled(), "model": state.claude.model }))
}

/// Asks Claude (or reads the cache); on any failure returns the rule-based answer.
async fn with_claude(
    state: &AppState,
    cache_key: String,
    system: &str,
    prompt: String,
    schema: serde_json::Value,
    rules: impl FnOnce() -> serde_json::Value,
) -> serde_json::Value {
    if let Some(hit) = state.ai_cache.lock().unwrap().get(&cache_key).cloned() {
        return json!({ "source": "claude", "model": state.claude.model, "cached": true, "result": hit });
    }
    match state.claude.json(system, &prompt, &schema).await {
        Ok(result) => {
            state.ai_cache.lock().unwrap().insert(cache_key, result.clone());
            json!({ "source": "claude", "model": state.claude.model, "cached": false, "result": result })
        }
        Err(error) => {
            if error != ai::AiError::Disabled {
                tracing::warn!("Claude unavailable, using rules: {error}");
            }
            json!({ "source": "rules", "fallbackReason": error.to_string(), "result": rules() })
        }
    }
}

async fn ai_review_summary(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AiQuery>,
) -> ApiResult<serde_json::Value> {
    let product = find(&state, &id)?.clone();
    let level = level_of(&q)?;
    let usage = q.usage.clone().unwrap_or_default();
    let reviews = state.catalog.reviews_for(&id).to_vec();
    if reviews.is_empty() {
        return Err(ApiError::NotFound(format!("'{id}' has no reviews")));
    }
    let prompt = ai::review_prompt(&product, &reviews, &level, &usage);
    let rules = || {
        let s = engine::summarise(&reviews);
        json!({ "headline": format!("Rated {:.1}/5 by {} customers", s.average, reviews.len()), "pros": s.pros, "cons": s.cons, "forYou": "" })
    };
    let key = format!("reviews:{id}:{level}:{usage}");
    Ok(Json(with_claude(&state, key, ai::REVIEW_SYSTEM, prompt, ai::review_summary_schema(), rules).await))
}

async fn ai_explain(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AiQuery>,
) -> ApiResult<serde_json::Value> {
    let product = find(&state, &id)?.clone();
    let level = level_of(&q)?;
    let prompt = ai::explain_prompt(&product, &level);
    let key = format!("explain:{id}:{level}");
    let rules = || ai::explain_with_rules(&product, &level);
    Ok(Json(with_claude(&state, key, ai::EXPLAIN_SYSTEM, prompt, ai::explain_schema(), rules).await))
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
        .route("/api/ai/status", get(ai_status))
        .route("/api/products/{id}/ai/review-summary", get(ai_review_summary))
        .route("/api/products/{id}/ai/explain", get(ai_explain))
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
