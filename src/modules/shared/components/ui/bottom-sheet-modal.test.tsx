import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BottomSheetModal } from "./bottom-sheet-modal";

describe("BottomSheetModal", () => {
  it("renders its title, description and children when open", () => {
    render(
      <BottomSheetModal
        isOpen
        onClose={vi.fn()}
        title="Detalle de apuesta"
        description="Apuesta #1048"
      >
        <p>Contenido del modal</p>
      </BottomSheetModal>,
    );

    expect(
      screen.getByRole("dialog", { name: "Detalle de apuesta" }),
    ).toHaveAttribute("aria-describedby");
    expect(screen.getByText("Apuesta #1048")).toBeInTheDocument();
    expect(screen.getByText("Contenido del modal")).toBeInTheDocument();
    expect(document.body).toHaveStyle({ overflow: "hidden" });
  });

  it("does not render the dialog when closed", () => {
    render(
      <BottomSheetModal isOpen={false} onClose={vi.fn()} title="Modal">
        Contenido
      </BottomSheetModal>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls onClose from the close control", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <BottomSheetModal isOpen onClose={onClose} title="Modal">
        Contenido
      </BottomSheetModal>,
    );

    await user.click(screen.getByRole("button", { name: "Cerrar modal" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <BottomSheetModal isOpen onClose={onClose} title="Modal">
        Contenido
      </BottomSheetModal>,
    );

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
