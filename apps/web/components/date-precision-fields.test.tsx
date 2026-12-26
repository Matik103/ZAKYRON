/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { DatePrecisionFields } from "@/components/date-precision-fields";

afterEach(() => cleanup());

describe("DatePrecisionFields", () => {
  it("shows a past-date calendar by default and hides it when the date is unknown", async () => {
    const user = userEvent.setup();
    render(<form><DatePrecisionFields precisionName="birthPrecision" dateName="birthDate" label="Birth date" /></form>);

    expect(screen.getByRole("grid", { name: "Past dates" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next month" })).toHaveProperty("disabled", true);

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const futureDay = screen.queryByRole("button", { name: tomorrow });
    if (futureDay) expect(futureDay).toHaveProperty("disabled", true);

    await user.selectOptions(screen.getByLabelText("How precise is this date?"), "year");
    expect(screen.getByText("Year")).toBeTruthy();
    expect(screen.queryByRole("grid", { name: "Past dates" })).toBeNull();

    await user.selectOptions(screen.getByLabelText("How precise is this date?"), "unknown");
    expect(screen.queryByRole("grid", { name: "Past dates" })).toBeNull();
    expect(screen.getByText("No calendar date will be stored. Choose a precision above if the day, month, or year is known.")).toBeTruthy();
  });
});
