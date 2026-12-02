import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

function CounterCard() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <span>Units: {count}</span>
      <button type="button" onClick={() => setCount((c) => c + 1)}>
        Add Unit
      </button>
    </div>
  );
}

describe("remzik-web test harness", () => {
  it("renders UI and handles user interaction", async () => {
    const user = userEvent.setup();
    render(<CounterCard />);

    expect(screen.getByText("Units: 0")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /add unit/i }));
    expect(screen.getByText("Units: 1")).toBeInTheDocument();
  });
});
