import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import ErrorPage from "./error";
import GlobalError from "./global-error";

describe("error pages", () => {
  it("says what happened in plain words and offers one way to try again", () => {
    const retry = vi.fn();
    const { container } = render(<ErrorPage retry={retry} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Something went wrong.");
    expect(container.querySelectorAll('[data-variant="primary"]')).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("points the header links at the home page, since this page has no sections", () => {
    render(<ErrorPage retry={() => {}} />);
    expect(screen.getByRole("link", { name: "How" })).toHaveAttribute("href", "/#how");
  });

  it("global-error renders its own html and body, with a language", () => {
    const html = renderToStaticMarkup(<GlobalError retry={() => {}} />);
    expect(html).toContain('<html lang="en"');
    expect(html).toContain("<body>");
    expect(html).toContain("Try again");
  });
});
