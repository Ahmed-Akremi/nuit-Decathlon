//! Product catalogue loaded from `data/catalog.json` (exported from the front end).

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Review {
    pub id: u32,
    pub author: String,
    pub rating: u8,
    pub level: String,
    #[serde(rename = "use")]
    pub usage: String,
    pub date: String,
    pub helpful: u32,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeometryRow {
    pub key: String,
    pub label: String,
    pub unit: String,
    pub values: Vec<f64>,
    pub hint: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Geometry {
    pub columns: Vec<String>,
    pub rider_height: Vec<[u32; 2]>,
    pub rows: Vec<GeometryRow>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkshopService {
    pub id: String,
    pub name: String,
    pub minutes: u32,
    pub price: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkshopStore {
    pub name: String,
    pub distance_km: f64,
    pub slots_in_days: Vec<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workshop {
    pub services: Vec<WorkshopService>,
    pub stores: Vec<WorkshopStore>,
}

/// A product sheet. Fields the API does not interpret stay in `extra`
/// and are returned untouched.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Product {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub complexity: String,
    pub price: f64,
    pub sizes: Vec<String>,
    #[serde(default)]
    pub geometry: Option<Geometry>,
    #[serde(default)]
    pub workshop: Option<Workshop>,
    #[serde(flatten)]
    pub extra: HashMap<String, Value>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Catalog {
    pub products: Vec<Product>,
    pub reviews: HashMap<String, Vec<Review>>,
}

impl Catalog {
    pub fn from_json(json: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_str(json)
    }

    /// The catalogue shipped with the binary.
    pub fn embedded() -> Self {
        Self::from_json(include_str!("../data/catalog.json")).expect("data/catalog.json is valid")
    }

    pub fn product(&self, id: &str) -> Option<&Product> {
        self.products.iter().find(|p| p.id == id)
    }

    pub fn reviews_for(&self, id: &str) -> &[Review] {
        self.reviews.get(id).map(Vec::as_slice).unwrap_or(&[])
    }
}
