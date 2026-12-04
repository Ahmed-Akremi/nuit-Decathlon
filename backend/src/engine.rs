//! Smart engine: review analysis, personalised ranking, summary and size guide.
//! Same rules as `src/productDetails.js` in the front end.

use crate::catalog::{Product, Review};
use serde::Serialize;
use std::collections::BTreeMap;

pub const TOPICS: &[(&str, &[&str])] = &[
    ("comfort", &["comfortable", "comfort", "soft", "buzz", "blister", "rubbing"]),
    ("durability", &["wash", "holes", "wore", "washing", "bearings", "stiffness", "still"]),
    ("sizing", &["size", "tight", "reach", "stem", "height", "saddle", "slipped"]),
    ("performance", &["tempo", "slower", "gearing", "heavier", "kg", "race", "raced", "stable"]),
    ("service", &["workshop", "appointment", "adjusted", "set-up", "wait"]),
    ("value", &["value", "price", "pack", "fair"]),
];
const POSITIVE: &[&str] = &[
    "no more", "great", "good", "excellent", "comfortable", "stable", "enough", "peace", "smooth", "fair", "right", "soft",
    "anywhere",
];
const NEGATIVE: &[&str] = &["too", "wore", "tight", "slipped", "slower", "heavier", "wait", "thin", "small stones", "had to"];

/// Reference "today" used for freshness, so results are reproducible (event date).
pub const TODAY: &str = "2026-12-04";

#[derive(Debug, Clone, Serialize)]
pub struct AnalysedReview {
    #[serde(flatten)]
    pub review: Review,
    pub topics: Vec<String>,
    /// From -1 (negative) to 1 (positive).
    pub sentiment: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct RankedReview {
    #[serde(flatten)]
    pub analysed: AnalysedReview,
    pub score: f64,
    /// Why this review is shown to this visitor.
    pub reasons: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct Visitor<'a> {
    pub level: Option<&'a str>,
    pub usage: Option<&'a str>,
    pub topic: Option<&'a str>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct Summary {
    pub average: f64,
    pub pros: Vec<String>,
    pub cons: Vec<String>,
    pub topics: Vec<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct SizeAdvice {
    pub size: String,
    pub note: String,
    pub confidence: u8,
}

pub fn analyse(review: &Review) -> AnalysedReview {
    let text = review.text.to_lowercase();
    let topics = TOPICS
        .iter()
        .filter(|(_, words)| words.iter().any(|w| text.contains(w)))
        .map(|(t, _)| t.to_string())
        .collect();
    let pos = POSITIVE.iter().filter(|w| text.contains(*w)).count() as f64;
    let neg = NEGATIVE.iter().filter(|w| text.contains(*w)).count() as f64;
    let sentiment = ((pos - neg) / 3.0 + (review.rating as f64 - 3.0) / 2.0).clamp(-1.0, 1.0);
    AnalysedReview { review: review.clone(), topics, sentiment }
}

/// Days since 1970-01-01 for a `YYYY-MM-DD` date (proleptic Gregorian).
pub fn days_from_iso(date: &str) -> Option<i64> {
    let mut parts = date.splitn(3, '-').map(|p| p.parse::<i64>());
    let (y, m, d) = (parts.next()?.ok()?, parts.next()?.ok()?, parts.next()?.ok()?);
    if !(1..=12).contains(&m) || !(1..=31).contains(&d) {
        return None;
    }
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    Some(era * 146_097 + doe - 719_468)
}

/// Rank reviews for a visitor: same level and same use first, then
/// helpfulness and freshness.
pub fn rank(reviews: &[Review], visitor: &Visitor) -> Vec<RankedReview> {
    let today = days_from_iso(TODAY).unwrap_or(0);
    let mut ranked: Vec<RankedReview> = reviews
        .iter()
        .map(analyse)
        .filter(|a| visitor.topic.map_or(true, |t| a.topics.iter().any(|x| x == t)))
        .map(|a| {
            let mut reasons = Vec::new();
            let mut score = (1.0 + a.review.helpful as f64).log2();
            if visitor.level == Some(a.review.level.as_str()) {
                score += 3.0;
                reasons.push(if a.review.level == "expert" { "Expert like you" } else { "Beginner like you" }.to_string());
            }
            if let Some(usage) = visitor.usage.filter(|u| !u.is_empty()) {
                if a.review.usage == usage {
                    score += 2.5;
                    reasons.push(format!("Same use: {usage}"));
                }
            }
            let age = days_from_iso(&a.review.date).map_or(365, |d| today - d) as f64;
            score += (2.0 - age / 90.0).max(0.0);
            if age < 45.0 {
                reasons.push("Recent".to_string());
            }
            RankedReview { analysed: a, score, reasons }
        })
        .collect();
    ranked.sort_by(|a, b| b.score.total_cmp(&a.score));
    ranked
}

pub fn summarise(reviews: &[Review]) -> Summary {
    let analysed: Vec<AnalysedReview> = reviews.iter().map(analyse).collect();
    let mut tally: BTreeMap<String, (u32, u32)> = BTreeMap::new();
    for r in &analysed {
        for t in &r.topics {
            let entry = tally.entry(t.clone()).or_default();
            if r.sentiment >= 0.0 {
                entry.0 += 1
            } else {
                entry.1 += 1
            }
        }
    }
    let mut pros: Vec<(&String, &(u32, u32))> = tally.iter().filter(|(_, (p, n))| p > n).collect();
    pros.sort_by(|a, b| b.1 .0.cmp(&a.1 .0));
    // A topic is a watch-out as soon as a real share of reviews complain about it.
    let mut cons: Vec<(&String, &(u32, u32))> = tally.iter().filter(|(_, (p, n))| *n > 0 && n * 2 >= *p).collect();
    cons.sort_by(|a, b| b.1 .1.cmp(&a.1 .1));
    let average = if analysed.is_empty() {
        0.0
    } else {
        analysed.iter().map(|r| r.review.rating as f64).sum::<f64>() / analysed.len() as f64
    };
    Summary {
        average: (average * 100.0).round() / 100.0,
        pros: pros.into_iter().map(|(t, _)| t.clone()).collect(),
        cons: cons.into_iter().map(|(t, _)| t.clone()).collect(),
        topics: tally.keys().cloned().collect(),
    }
}

/// Socks: size from the shoe size. Bikes: frame from height, checked against
/// standover with the inseam (at least 3 cm of clearance).
pub fn recommend_size(product: &Product, height_cm: f64, inseam_cm: f64, shoe_size: f64) -> SizeAdvice {
    if product.kind == "Socks" {
        let ranges = [(35.0, 38.0), (39.0, 42.0), (43.0, 46.0), (47.0, 50.0)];
        let index = ranges.iter().position(|(a, b)| shoe_size >= *a && shoe_size <= *b).unwrap_or(if shoe_size < 35.0 { 0 } else { 3 });
        let size = product.sizes.get(index).cloned().unwrap_or_default();
        let at_top = shoe_size == ranges[index].1;
        let note = if at_top {
            let next = product.sizes.get(index + 1).unwrap_or(&size);
            format!("You are at the top of the {size} range: if you like a looser fit, take {next}.")
        } else {
            format!("Shoe size {shoe_size} sits comfortably in {size}.")
        };
        return SizeAdvice { size, note, confidence: if at_top { 78 } else { 95 } };
    }
    if let Some(geo) = &product.geometry {
        let last = geo.columns.len() - 1;
        let mut index = geo
            .rider_height
            .iter()
            .position(|[a, b]| height_cm >= *a as f64 && height_cm < *b as f64)
            .unwrap_or(if height_cm < geo.rider_height[0][0] as f64 { 0 } else { last });
        let standover = geo.rows.iter().find(|r| r.key == "standover");
        let clearance = |i: usize| standover.map_or(100.0, |r| inseam_cm * 10.0 - r.values[i]);
        let [lo, hi] = geo.rider_height[index];
        let mut note = format!("{height_cm} cm fits {} ({lo}–{hi} cm).", geo.columns[index]);
        if clearance(index) < 30.0 && index > 0 {
            index -= 1;
            note = format!(
                "Your inseam ({inseam_cm} cm) leaves too little standover room on the larger frame: {} is safer.",
                geo.columns[index]
            );
        } else {
            note.push_str(&format!(" Standover clearance: {} cm.", (clearance(index) / 10.0).round()));
        }
        let confidence = if clearance(index) < 50.0 { 82 } else { 93 };
        return SizeAdvice { size: geo.columns[index].clone(), note, confidence };
    }
    SizeAdvice { size: product.sizes.get(1).cloned().unwrap_or_default(), note: String::new(), confidence: 80 }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::catalog::Catalog;

    fn review(text: &str, rating: u8, level: &str, usage: &str, date: &str, helpful: u32) -> Review {
        Review {
            id: 1,
            author: "Test".into(),
            rating,
            level: level.into(),
            usage: usage.into(),
            date: date.into(),
            helpful,
            text: text.into(),
        }
    }

    #[test]
    fn dates_convert_to_days() {
        assert_eq!(days_from_iso("1970-01-01"), Some(0));
        assert_eq!(days_from_iso("2026-12-04").unwrap() - days_from_iso("2026-11-04").unwrap(), 30);
        assert_eq!(days_from_iso("2024-03-01").unwrap() - days_from_iso("2024-02-28").unwrap(), 2); // leap year
        assert_eq!(days_from_iso("not-a-date"), None);
        assert_eq!(days_from_iso("2026-13-01"), None);
    }

    #[test]
    fn analyse_finds_topics_and_tone() {
        let good = analyse(&review("Very comfortable, great value with the pack.", 5, "beginner", "running", "2026-11-01", 3));
        assert!(good.topics.contains(&"comfort".to_string()));
        assert!(good.topics.contains(&"value".to_string()));
        assert!(good.sentiment > 0.5);

        let bad = analyse(&review("Too tight, the sock slipped under the heel.", 2, "beginner", "running", "2026-11-01", 3));
        assert!(bad.topics.contains(&"sizing".to_string()));
        assert!(bad.sentiment < 0.0);
    }

    #[test]
    fn sentiment_stays_between_minus_one_and_one() {
        let r = analyse(&review("great good excellent comfortable stable smooth", 5, "expert", "road", "2026-11-01", 0));
        assert!(r.sentiment <= 1.0);
        let r = analyse(&review("too tight wore slipped slower heavier thin", 1, "expert", "road", "2026-11-01", 0));
        assert!(r.sentiment >= -1.0);
    }

    #[test]
    fn rank_prefers_same_level_and_use() {
        let reviews = vec![
            review("Fine for races.", 4, "expert", "road", "2026-10-01", 30),
            review("Comfortable for my first runs.", 4, "beginner", "running", "2026-10-01", 30),
        ];
        let ranked = rank(&reviews, &Visitor { level: Some("beginner"), usage: Some("running"), topic: None });
        assert_eq!(ranked[0].analysed.review.level, "beginner");
        assert!(ranked[0].reasons.contains(&"Beginner like you".to_string()));
        assert!(ranked[0].reasons.contains(&"Same use: running".to_string()));
        assert!(ranked[0].score > ranked[1].score);
    }

    #[test]
    fn rank_filters_by_topic() {
        let reviews = vec![
            review("Comfortable.", 5, "beginner", "running", "2026-10-01", 1),
            review("Workshop wait was long.", 2, "beginner", "gravel", "2026-10-01", 1),
        ];
        let ranked = rank(&reviews, &Visitor { topic: Some("service"), ..Default::default() });
        assert_eq!(ranked.len(), 1);
        assert!(ranked[0].analysed.topics.contains(&"service".to_string()));
    }

    #[test]
    fn summary_lists_pros_and_watch_outs() {
        let catalog = Catalog::embedded();
        let summary = summarise(catalog.reviews_for("gravel-gr520"));
        assert!(summary.pros.contains(&"performance".to_string()));
        assert!(summary.cons.contains(&"service".to_string()), "the workshop wait complaint must surface");
        assert!(summary.average > 3.5 && summary.average < 5.0);
        assert!(summarise(&[]).topics.is_empty());
    }

    #[test]
    fn sock_size_from_shoe_size() {
        let catalog = Catalog::embedded();
        let socks = catalog.product("run-socks-ankle").unwrap();
        assert_eq!(recommend_size(socks, 178.0, 82.0, 40.0).size, "39-42");
        let top = recommend_size(socks, 178.0, 82.0, 42.0);
        assert_eq!(top.size, "39-42");
        assert!(top.note.contains("43-46"), "at the top of a range the next size is suggested");
        assert!(top.confidence < 90);
        assert_eq!(recommend_size(socks, 178.0, 82.0, 33.0).size, "35-38");
        assert_eq!(recommend_size(socks, 178.0, 82.0, 52.0).size, "47-50");
    }

    #[test]
    fn frame_size_from_height_and_inseam() {
        let catalog = Catalog::embedded();
        let bike = catalog.product("gravel-gr520").unwrap();
        assert_eq!(recommend_size(bike, 178.0, 82.0, 42.0).size, "M");
        assert_eq!(recommend_size(bike, 155.0, 70.0, 42.0).size, "XS");
        assert_eq!(recommend_size(bike, 199.0, 95.0, 42.0).size, "XL");
        // Short inseam for the height: one size down for standover safety.
        let short = recommend_size(bike, 178.0, 79.0, 42.0);
        assert_eq!(short.size, "S");
        assert!(short.note.contains("standover"));
    }
}
