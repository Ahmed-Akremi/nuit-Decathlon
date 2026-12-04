//! Level 4 — a real LLM (Claude) behind the product page.
//!
//! Two tasks, both answered as JSON that matches a schema (structured outputs):
//! - summarise the reviews of a product for one visitor (level + use);
//! - rewrite the product sheet for a beginner or an expert.
//!
//! There is no official Rust SDK, so this calls the Messages API over HTTP.
//! The key stays on the server (`ANTHROPIC_API_KEY`). When there is no key, the
//! network fails or Claude declines, the routes fall back to the rule engine,
//! so the page always gets an answer.

use crate::catalog::{Product, Review};
use serde_json::{json, Value};
use std::time::Duration;

pub const DEFAULT_MODEL: &str = "claude-opus-5-5";
const API_VERSION: &str = "2026-10-21";
const FALLBACK_BETA: &str = "server-side-fallback-2026-07-01";
/// Models that accept `fallbacks: "default"` (re-run on another model if this one declines).
const FALLBACK_MODELS: &[&str] = &["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-2", "claude-fable-5-1"];

#[derive(Debug, Clone, PartialEq)]
pub enum AiError {
    /// No API key configured.
    Disabled,
    Network(String),
    Status(u16, String),
    Refusal,
    Truncated,
    BadOutput(String),
}

impl std::fmt::Display for AiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            AiError::Disabled => write!(f, "no ANTHROPIC_API_KEY on the server"),
            AiError::Network(e) => write!(f, "network error: {e}"),
            AiError::Status(code, body) => write!(f, "Claude API answered {code}: {body}"),
            AiError::Refusal => write!(f, "Claude declined this request"),
            AiError::Truncated => write!(f, "answer cut off (max_tokens)"),
            AiError::BadOutput(e) => write!(f, "unexpected answer: {e}"),
        }
    }
}

#[derive(Clone)]
pub struct ClaudeClient {
    http: reqwest::Client,
    api_key: Option<String>,
    base_url: String,
    pub model: String,
}

impl ClaudeClient {
    pub fn new(api_key: Option<String>, base_url: impl Into<String>, model: impl Into<String>) -> Self {
        let http = reqwest::Client::builder().timeout(Duration::from_secs(45)).build().expect("http client");
        let api_key = api_key.filter(|k| !k.trim().is_empty());
        Self { http, api_key, base_url: base_url.into().trim_end_matches('/').to_string(), model: model.into() }
    }

    /// No key: every call falls back to the rules.
    pub fn disabled() -> Self {
        Self::new(None, "https://api.anthropic.com", DEFAULT_MODEL)
    }

    /// `ANTHROPIC_API_KEY`, optional `ANTHROPIC_BASE_URL` and `CLAUDE_MODEL`.
    pub fn from_env() -> Self {
        Self::new(
            std::env::var("ANTHROPIC_API_KEY").ok(),
            std::env::var("ANTHROPIC_BASE_URL").unwrap_or_else(|_| "https://api.anthropic.com".into()),
            std::env::var("CLAUDE_MODEL").unwrap_or_else(|_| DEFAULT_MODEL.into()),
        )
    }

    pub fn enabled(&self) -> bool {
        self.api_key.is_some()
    }

    /// The request body, kept separate so tests can check it.
    pub fn request_body(&self, system: &str, prompt: &str, schema: &Value) -> Value {
        let mut body = json!({
            "model": self.model,
            "max_tokens": 4000,
            "system": system,
            "messages": [{ "role": "user", "content": prompt }],
            "output_config": {
                // Short, factual rewriting: low effort keeps the page fast.
                "effort": "low",
                "format": { "type": "json_schema", "schema": schema }
            }
        });
        if FALLBACK_MODELS.contains(&self.model.as_str()) {
            body["fallbacks"] = json!("default");
        }
        body
    }

    /// One call to the Messages API; returns the JSON object Claude wrote.
    pub async fn json(&self, system: &str, prompt: &str, schema: &Value) -> Result<Value, AiError> {
        let key = self.api_key.as_ref().ok_or(AiError::Disabled)?;
        let mut request = self
            .http
            .post(format!("{}/v1/messages", self.base_url))
            .header("x-api-key", key)
            .header("anthropic-version", API_VERSION)
            .header("content-type", "application/json");
        if FALLBACK_MODELS.contains(&self.model.as_str()) {
            request = request.header("anthropic-beta", FALLBACK_BETA);
        }
        let response = request
            .json(&self.request_body(system, prompt, schema))
            .send()
            .await
            .map_err(|e| AiError::Network(e.to_string()))?;
        let status = response.status();
        let text = response.text().await.map_err(|e| AiError::Network(e.to_string()))?;
        if !status.is_success() {
            let message = serde_json::from_str::<Value>(&text)
                .ok()
                .and_then(|v| v["error"]["message"].as_str().map(String::from))
                .unwrap_or_else(|| text.chars().take(200).collect());
            return Err(AiError::Status(status.as_u16(), message));
        }
        parse_message(&text)
    }
}

/// Reads a Messages API response: checks why it stopped, then parses the text as JSON.
pub fn parse_message(raw: &str) -> Result<Value, AiError> {
    let message: Value = serde_json::from_str(raw).map_err(|e| AiError::BadOutput(e.to_string()))?;
    match message["stop_reason"].as_str() {
        Some("refusal") => return Err(AiError::Refusal),
        Some("max_tokens") => return Err(AiError::Truncated),
        _ => {}
    }
    let text: String = message["content"]
        .as_array()
        .ok_or_else(|| AiError::BadOutput("no content".into()))?
        .iter()
        .filter(|block| block["type"] == "text")
        .filter_map(|block| block["text"].as_str())
        .collect();
    serde_json::from_str(&text).map_err(|e| AiError::BadOutput(format!("not JSON: {e}")))
}

// ------------------------------------------------------------------ prompts

fn string_list(description: &str) -> Value {
    json!({ "type": "array", "description": description, "items": { "type": "string" } })
}

pub fn review_summary_schema() -> Value {
    json!({
        "type": "object",
        "additionalProperties": false,
        "required": ["headline", "pros", "cons", "forYou"],
        "properties": {
            "headline": { "type": "string", "description": "One sentence verdict, at most 18 words." },
            "pros": string_list("2 to 4 things customers like, each under 12 words."),
            "cons": string_list("0 to 3 things to watch out for, each under 12 words. Empty if none."),
            "forYou": { "type": "string", "description": "One or two sentences for this visitor's level and use." }
        }
    })
}

pub fn explain_schema() -> Value {
    json!({
        "type": "object",
        "additionalProperties": false,
        "required": ["headline", "intro", "points", "tip"],
        "properties": {
            "headline": { "type": "string" },
            "intro": { "type": "string" },
            "points": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": false,
                    "required": ["title", "text"],
                    "properties": { "title": { "type": "string" }, "text": { "type": "string" } }
                }
            },
            "tip": { "type": "string" }
        }
    })
}

pub const REVIEW_SYSTEM: &str = "You summarise customer reviews for a Decathlon product page. \
Use only what the reviews say: never invent a fact, a number or a feature. \
Write plain English for shoppers. Weigh reviews from people with the same level and use as the visitor more heavily, \
and say so in forYou when it matters.";

pub const EXPLAIN_SYSTEM: &str = "You rewrite Decathlon product sheets for one reader. \
Use only facts from the product data you are given; never invent specifications. \
For a beginner: plain words, no jargon or explain it in a few words, focus on what it changes for them, 3 to 4 points. \
For an expert: precise technical vocabulary, numbers and units from the data, 4 to 6 points. \
The tip is one practical sentence (setup, sizing, care or a workshop service from the data).";

pub fn review_prompt(product: &Product, reviews: &[Review], level: &str, usage: &str) -> String {
    let list: Vec<Value> = reviews
        .iter()
        .map(|r| json!({ "rating": r.rating, "level": r.level, "use": r.usage, "date": r.date, "helpful": r.helpful, "text": r.text }))
        .collect();
    format!(
        "Product: {} ({})\nVisitor: level = {}, use = {}\n\nReviews (JSON):\n{}",
        product.name,
        product.kind,
        level,
        if usage.is_empty() { "not given" } else { usage },
        serde_json::to_string_pretty(&list).unwrap_or_default()
    )
}

/// Product data for the rewrite, without images, colours or prices.
pub fn product_facts(product: &Product) -> Value {
    let keep = ["subtitle", "description", "features", "fit", "components", "simple", "weight", "durability", "terrains", "repair", "packs"];
    let mut facts = json!({ "name": product.name, "type": product.kind, "sizes": product.sizes });
    for key in keep {
        if let Some(value) = product.extra.get(key) {
            facts[key] = value.clone();
        }
    }
    if let Some(geometry) = &product.geometry {
        facts["geometry"] = serde_json::to_value(geometry).unwrap_or(Value::Null);
    }
    if let Some(workshop) = &product.workshop {
        facts["workshopServices"] = serde_json::to_value(&workshop.services).unwrap_or(Value::Null);
    }
    facts
}

pub fn explain_prompt(product: &Product, level: &str) -> String {
    format!(
        "Reader level: {level}\n\nProduct data (JSON):\n{}",
        serde_json::to_string_pretty(&product_facts(product)).unwrap_or_default()
    )
}

// ----------------------------------------------------------- rule fallbacks

/// The rewrite without an LLM: the hand-written beginner / expert texts.
pub fn explain_with_rules(product: &Product, level: &str) -> Value {
    let pick = |v: &Value| v.get(level).and_then(Value::as_str).unwrap_or_default().to_string();
    let intro = product
        .extra
        .get("simple")
        .map(pick)
        .filter(|s| !s.is_empty())
        .or_else(|| product.extra.get("description").and_then(Value::as_str).map(String::from))
        .unwrap_or_default();
    let points: Vec<Value> = match product.extra.get("components").and_then(Value::as_array) {
        Some(components) => components
            .iter()
            .map(|c| json!({ "title": c["group"].as_str().unwrap_or_default(), "text": pick(c) }))
            .collect(),
        None => product
            .extra
            .get("features")
            .and_then(Value::as_array)
            .map(|f| f.iter().filter_map(Value::as_str).map(|t| json!({ "title": t, "text": "" })).collect())
            .unwrap_or_default(),
    };
    json!({ "headline": product.name, "intro": intro, "points": points, "tip": "" })
}
