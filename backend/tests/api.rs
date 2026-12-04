//! End-to-end tests of the HTTP API (requests go through the real router).

use axum::{
    body::Body,
    http::{Request, StatusCode},
    Router,
};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use smart_twin_api::{api_router, app, catalog::Catalog, AppState};
use tower::ServiceExt;

fn router() -> Router {
    api_router(AppState::new(Catalog::embedded()))
}

async fn call(router: &Router, method: &str, uri: &str, body: Option<Value>) -> (StatusCode, Value) {
    let mut request = Request::builder().method(method).uri(uri);
    let body = match body {
        Some(json) => {
            request = request.header("content-type", "application/json");
            Body::from(json.to_string())
        }
        None => Body::empty(),
    };
    let response = router.clone().oneshot(request.body(body).unwrap()).await.unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let value = if bytes.is_empty() { Value::Null } else { serde_json::from_slice(&bytes).unwrap_or(Value::Null) };
    (status, value)
}

async fn get(router: &Router, uri: &str) -> (StatusCode, Value) {
    call(router, "GET", uri, None).await
}

#[tokio::test]
async fn health_is_ok() {
    let (status, body) = get(&router(), "/api/health").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["status"], "ok");
}

#[tokio::test]
async fn lists_both_layouts() {
    let (status, body) = get(&router(), "/api/products").await;
    assert_eq!(status, StatusCode::OK);
    let products = body["products"].as_array().unwrap();
    let complexities: Vec<&str> = products.iter().map(|p| p["complexity"].as_str().unwrap()).collect();
    assert!(complexities.contains(&"simple"));
    assert!(complexities.contains(&"technical"));
    assert!(products.iter().all(|p| p["reviewCount"].as_u64().unwrap() > 0));
}

#[tokio::test]
async fn product_detail_keeps_all_fields() {
    let (status, body) = get(&router(), "/api/products/gravel-gr520").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["type"], "Bikes");
    assert!(body["geometry"]["rows"].as_array().unwrap().len() >= 5);
    // Fields the API does not model are still returned (flattened extras).
    assert!(body["terrains"].is_array());
    assert!(body["components"].is_array());
}

#[tokio::test]
async fn unknown_product_is_404_with_message() {
    let (status, body) = get(&router(), "/api/products/nope").await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert!(body["error"].as_str().unwrap().contains("nope"));
}

#[tokio::test]
async fn reviews_are_personalised() {
    let r = router();
    let (status, body) = get(&r, "/api/products/gravel-gr520/reviews?level=expert&use=bikepacking").await;
    assert_eq!(status, StatusCode::OK);
    let first = &body["reviews"][0];
    assert_eq!(first["level"], "expert");
    assert_eq!(first["use"], "bikepacking");
    let reasons: Vec<&str> = first["reasons"].as_array().unwrap().iter().map(|v| v.as_str().unwrap()).collect();
    assert!(reasons.contains(&"Expert like you"));
    assert!(body["summary"]["pros"].is_array());

    let (_, beginner) = get(&r, "/api/products/gravel-gr520/reviews?level=beginner&use=commute").await;
    assert_eq!(beginner["reviews"][0]["level"], "beginner");
}

#[tokio::test]
async fn reviews_filter_and_sort() {
    let r = router();
    let (_, by_topic) = get(&r, "/api/products/run-socks-ankle/reviews?topic=sizing").await;
    let list = by_topic["reviews"].as_array().unwrap();
    assert!(!list.is_empty());
    assert!(list.iter().all(|v| v["topics"].as_array().unwrap().iter().any(|t| t == "sizing")));

    let (_, critical) = get(&r, "/api/products/run-socks-ankle/reviews?sort=critical").await;
    let ratings: Vec<u64> = critical["reviews"].as_array().unwrap().iter().map(|v| v["rating"].as_u64().unwrap()).collect();
    assert!(ratings.windows(2).all(|w| w[0] <= w[1]), "critical first: {ratings:?}");

    let (_, recent) = get(&r, "/api/products/run-socks-ankle/reviews?sort=recent").await;
    let dates: Vec<&str> = recent["reviews"].as_array().unwrap().iter().map(|v| v["date"].as_str().unwrap()).collect();
    assert!(dates.windows(2).all(|w| w[0] >= w[1]), "newest first: {dates:?}");
}

#[tokio::test]
async fn reviews_reject_bad_parameters() {
    let r = router();
    assert_eq!(get(&r, "/api/products/run-socks-ankle/reviews?level=guru").await.0, StatusCode::BAD_REQUEST);
    assert_eq!(get(&r, "/api/products/run-socks-ankle/reviews?sort=random").await.0, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn size_guide() {
    let r = router();
    let (status, bike) = get(&r, "/api/products/gravel-gr520/size?height=178&inseam=82").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(bike["size"], "M");
    let (_, socks) = get(&r, "/api/products/run-socks-ankle/size?shoe=44").await;
    assert_eq!(socks["size"], "43-46");
    assert_eq!(get(&r, "/api/products/gravel-gr520/size?height=20").await.0, StatusCode::BAD_REQUEST);
    assert_eq!(get(&r, "/api/products/gravel-gr520/size?height=abc").await.0, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn workshop_only_for_technical_products() {
    let r = router();
    let (status, body) = get(&r, "/api/products/gravel-gr520/workshop").await;
    assert_eq!(status, StatusCode::OK);
    assert!(body["services"].as_array().unwrap().len() >= 2);
    assert_eq!(get(&r, "/api/products/run-socks-ankle/workshop").await.0, StatusCode::NOT_FOUND);
}

fn booking(slot: &str) -> Value {
    json!({ "productId": "gravel-gr520", "serviceId": "setup", "store": "Decathlon Wagram", "slot": slot })
}

#[tokio::test]
async fn booking_flow_and_double_booking() {
    let r = router();
    let (status, created) = call(&r, "POST", "/api/bookings", Some(booking("2026-12-05T09:00"))).await;
    assert_eq!(status, StatusCode::CREATED);
    assert_eq!(created["store"], "Decathlon Wagram");

    // Same store and slot again: refused.
    let (status, body) = call(&r, "POST", "/api/bookings", Some(booking("2026-12-05T09:00"))).await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert!(body["error"].as_str().unwrap().contains("already booked"));

    // Another slot is fine, and both show up.
    assert_eq!(call(&r, "POST", "/api/bookings", Some(booking("2026-12-05T10:30"))).await.0, StatusCode::CREATED);
    let (_, list) = get(&r, "/api/bookings").await;
    assert_eq!(list["bookings"].as_array().unwrap().len(), 2);
    let (_, workshop) = get(&r, "/api/products/gravel-gr520/workshop").await;
    assert_eq!(workshop["taken"].as_array().unwrap().len(), 2);
}

#[tokio::test]
async fn booking_validation() {
    let r = router();
    let mut bad_service = booking("2026-12-05T09:00");
    bad_service["serviceId"] = json!("polish");
    assert_eq!(call(&r, "POST", "/api/bookings", Some(bad_service)).await.0, StatusCode::BAD_REQUEST);

    let mut bad_store = booking("2026-12-05T09:00");
    bad_store["store"] = json!("Nowhere");
    assert_eq!(call(&r, "POST", "/api/bookings", Some(bad_store)).await.0, StatusCode::BAD_REQUEST);

    for slot in ["tomorrow", "2026-12-05", "2026-12-05T25:00", "2026-14-05T09:00"] {
        assert_eq!(call(&r, "POST", "/api/bookings", Some(booking(slot))).await.0, StatusCode::BAD_REQUEST, "{slot}");
    }

    let mut socks = booking("2026-12-05T09:00");
    socks["productId"] = json!("run-socks-ankle");
    assert_eq!(call(&r, "POST", "/api/bookings", Some(socks)).await.0, StatusCode::BAD_REQUEST);

    // Missing fields / not JSON.
    assert!(call(&r, "POST", "/api/bookings", Some(json!({ "productId": "gravel-gr520" }))).await.0.is_client_error());
}

#[tokio::test]
async fn serves_front_end_with_spa_fallback() {
    let dir = std::env::temp_dir().join(format!("smart-twin-static-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("index.html"), "<!doctype html><title>Smart Twin</title>").unwrap();
    let full = app(AppState::new(Catalog::embedded()), Some(dir.clone()));

    for uri in ["/", "/some/client/route"] {
        let response = full.clone().oneshot(Request::get(uri).body(Body::empty()).unwrap()).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK, "{uri}");
        let html = response.into_body().collect().await.unwrap().to_bytes();
        assert!(String::from_utf8_lossy(&html).contains("Smart Twin"));
    }
    // The API still answers next to the static files.
    let response = full.oneshot(Request::get("/api/health").body(Body::empty()).unwrap()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    std::fs::remove_dir_all(dir).ok();
}
