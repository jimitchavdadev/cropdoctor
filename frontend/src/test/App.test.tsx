import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthPanel } from "../components/AuthPanel";
import { DiagnosePanel } from "../components/DiagnosePanel";
import { ReviewAndLibraryPanel } from "../components/ReviewAndLibraryPanel";

describe("CropDoctor UI", () => {
  it("fills agronomist demo account", () => {
    render(<AuthPanel onAuth={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Demo Agronomist/i }));
    expect((screen.getByLabelText(/Email/i) as HTMLInputElement).value).toBe("agronomist@cropdoctor.org");
  });

  it("renders DiagnosePanel probabilities and ReviewAndLibraryPanel", () => {
    const obs = {
      id: 1,
      crop_name: "Tomato",
      field_label: "Row 4",
      symptom_notes: "Target spots",
      predicted_label: "Early Blight",
      confidence: 0.84,
      severity_pct: 18.5,
      quality_score: 0.91,
      class_probabilities: { "Early Blight": 0.84, Healthy: 0.16 },
      mlflow_run_id: "run-123",
      review_status: "pending_review",
      expert_label: null,
      expert_notes: "",
      created_at: "2026-12-20T00:00:00Z",
    };
    render(<DiagnosePanel observations={[obs]} onDiagnosed={vi.fn()} />);
    expect(screen.getAllByText("84.0%").length).toBeGreaterThanOrEqual(1);

    render(
      <ReviewAndLibraryPanel
        user={{ id: 2, email: "ag@cropdoctor.org", full_name: "Dr. Patel", role: "agronomist" }}
        observations={[obs]}
        treatments={[
          {
            id: 1,
            disease_label: "Early Blight",
            pathogen_type: "Fungal",
            symptoms_summary: "Brown rings",
            recommended_action: "Prune lower leaves",
            active_ingredient: "Azoxystrobin",
            organic_option: "Copper octanoate",
            pre_harvest_interval_days: 3,
          },
        ]}
        trends={{
          total_observations: 1,
          pending_expert_review: 1,
          disease_distribution: { "Early Blight": 1 },
          crop_summary: { Tomato: { count: 1, avg_severity_pct: 18.5 } },
        }}
        onUpdated={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /Confirm/i })).toBeInTheDocument();
    expect(screen.getByText(/Copper octanoate/i)).toBeInTheDocument();
  });
});
