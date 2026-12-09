import { act, fireEvent, render, screen } from "@testing-library/react";
import { CopyButton } from "./CopyButton";

afterEach(() => {
  vi.useRealTimers();
});

function setClipboard(value: { writeText: (t: string) => Promise<void> } | undefined) {
  Object.defineProperty(navigator, "clipboard", { value, configurable: true });
}

async function click() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button"));
  });
}

describe("CopyButton", () => {
  it("copies the text, says Copied, then restores the label", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    render(<CopyButton text="/plugin install x" label="Copy" />);
    await click();
    expect(writeText).toHaveBeenCalledWith("/plugin install x");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button", { name: /^Copy \/plugin/ })).toBeInTheDocument();
  });

  it("names what it copies, so two Copy buttons can be told apart", () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    render(<CopyButton text="/plugin install x" label="Copy" />);
    expect(screen.getByRole("button", { name: "Copy /plugin install x" })).toBeInTheDocument();
  });

  it("announces a failed copy as an alert", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    render(<CopyButton text="x" label="Copy" />);
    await click();
    expect(screen.getByRole("alert")).toHaveTextContent("blocked copying");
  });

  it("never says Copied when the write is rejected", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    render(<CopyButton text="x" label="Copy" />);
    await click();
    expect(screen.getByRole("button", { name: /^Select and copy x/ })).toBeInTheDocument();
    expect(screen.queryByText("Copied")).toBeNull();
  });

  it("never says Copied when there is no clipboard API", async () => {
    setClipboard(undefined);
    render(<CopyButton text="x" label="Copy" />);
    await click();
    expect(screen.getByRole("button", { name: /^Select and copy x/ })).toBeInTheDocument();
  });
});
