import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileUpload } from "./file-upload";

afterEach(cleanup);

describe("FileUpload", () => {
  it("reports selected files and shows them in the ready list", () => {
    const onFilesAccepted = vi.fn();
    const file = new File(["receipt"], "receipt.pdf", { type: "application/pdf" });
    render(
      <FileUpload
        accept=".pdf,application/pdf"
        ariaLabel="Payment receipt"
        onFilesAccepted={onFilesAccepted}
      />,
    );

    fireEvent.change(screen.getByLabelText("Payment receipt file input"), { target: { files: [file] } });

    expect(onFilesAccepted).toHaveBeenCalledWith([file]);
    expect(screen.getByText("receipt.pdf")).toBeTruthy();
    expect(screen.getByText("Ready")).toBeTruthy();
  });

  it("rejects files that do not match the accepted types", () => {
    const onFilesAccepted = vi.fn();
    const file = new File(["notes"], "notes.txt", { type: "text/plain" });
    render(
      <FileUpload
        accept=".pdf,application/pdf"
        ariaLabel="Payment receipt"
        onFilesAccepted={onFilesAccepted}
      />,
    );

    fireEvent.change(screen.getByLabelText("Payment receipt file input"), { target: { files: [file] } });

    expect(onFilesAccepted).not.toHaveBeenCalled();
    expect(screen.getByText("That file type is not accepted here.")).toBeTruthy();
  });

  it("uses the controlled file selection to satisfy a required field", () => {
    const file = new File(["receipt"], "receipt.pdf", { type: "application/pdf" });
    const { rerender } = render(
      <FileUpload
        accept=".pdf"
        ariaLabel="Payment receipt"
        required
        selectedFiles={[]}
      />,
    );
    const input = screen.getByLabelText("Payment receipt file input") as HTMLInputElement;

    expect(input.required).toBe(true);

    rerender(
      <FileUpload
        accept=".pdf"
        ariaLabel="Payment receipt"
        required
        selectedFiles={[file]}
      />,
    );

    expect(input.required).toBe(false);
  });
});
