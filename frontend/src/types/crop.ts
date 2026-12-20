export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
}

export interface Observation {
  id: number;
  crop_name: string;
  field_label: string;
  symptom_notes: string;
  predicted_label: string;
  confidence: number;
  severity_pct: number;
  quality_score: number;
  class_probabilities: Record<string, number>;
  mlflow_run_id: string;
  review_status: string;
  expert_label: string | null;
  expert_notes: string;
  created_at: string;
}

export interface TreatmentGuide {
  id: number;
  disease_label: string;
  pathogen_type: string;
  symptoms_summary: string;
  recommended_action: string;
  active_ingredient: string;
  organic_option: string;
  pre_harvest_interval_days: number;
}

export interface TrendSummary {
  total_observations: number;
  pending_expert_review: number;
  disease_distribution: Record<string, number>;
  crop_summary: Record<string, { count: number; avg_severity_pct: number }>;
}
