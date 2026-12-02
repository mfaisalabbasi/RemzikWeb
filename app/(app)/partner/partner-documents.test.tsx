import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnerDocumentsPage from "./documents/page";
import { getPartnerDocuments } from "@/app/integrations/api/asset";

jest.mock("@/app/integrations/api/asset", () => ({
  getPartnerDocuments: jest.fn(),
}));

jest.mock("./documents/DocumentCard", () => ({
  __esModule: true,
  default: ({
    document: doc,
    onClick,
  }: {
    document: {
      id: string;
      title: string;
      assetName?: string;
      type?: string;
      status?: string;
    };
    onClick: () => void;
  }) => (
    <button type="button" data-testid={`doc-card-${doc.id}`} onClick={onClick}>
      <span>{doc.title}</span>
      {doc.assetName && <span>Asset: {doc.assetName}</span>}
      {doc.status && <span>Status: {doc.status}</span>}
    </button>
  ),
}));

jest.mock("./documents/DocumentDetailDrawer", () => ({
  __esModule: true,
  default: ({
    open,
    onClose,
    document: doc,
  }: {
    open: boolean;
    onClose: () => void;
    document: { id: string; title: string } | null;
  }) =>
    open && doc ? (
      <div data-testid="doc-drawer">
        <span>Drawer Doc: {doc.title}</span>
        <button type="button" onClick={onClose}>
          Close Drawer
        </button>
      </div>
    ) : null,
}));

const mockedGetPartnerDocuments = getPartnerDocuments as jest.Mock;

const sampleDocs = [
  {
    id: "doc-1",
    title: "Al Hamdaniyah Tower Legal Doc 1",
    type: "Agreement",
    status: "Approved",
  },
  {
    id: "doc-2",
    title: "Valuation & Yield Audit",
    asset: "Riyadh Logistics Park",
    trancheName: "Senior Murabaha",
    type: "Report",
    status: "Submitted",
  },
  {
    id: "doc-3",
    title: "Shariah Compliance Attestation",
    assetName: "Jeddah Marina SPV",
    type: "Certificate",
    status: "Pending",
  },
];

describe("Partner Documents Suite", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("loads documents, infers asset names, filters by search/asset/type/status, and opens/closes detail drawer", async () => {
    mockedGetPartnerDocuments.mockResolvedValueOnce({ data: sampleDocs });

    render(<PartnerDocumentsPage />);

    expect(
      screen.getByText("Loading compliance documents..."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText("Al Hamdaniyah Tower Legal Doc 1"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Asset: Al Hamdaniyah Tower"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Asset: Riyadh Logistics Park"),
      ).toBeInTheDocument();
      expect(screen.getByText("Asset: Jeddah Marina SPV")).toBeInTheDocument();
    });

    // Search filter (matches trancheName as well)
    const searchInput = screen.getByPlaceholderText(
      "Search documents by title or asset...",
    );
    fireEvent.change(searchInput, { target: { value: "Murabaha" } });
    expect(screen.getByText("Valuation & Yield Audit")).toBeInTheDocument();
    expect(
      screen.queryByText("Al Hamdaniyah Tower Legal Doc 1"),
    ).not.toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: "" } });

    // Selects order in DocumentsFilter: [0] All Assets, [1] All Document Categories, [2] All Compliance Statuses
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "Jeddah Marina SPV" } });
    expect(
      screen.getByText("Shariah Compliance Attestation"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Valuation & Yield Audit"),
    ).not.toBeInTheDocument();
    fireEvent.change(selects[0], { target: { value: "" } });

    fireEvent.change(selects[1], { target: { value: "Agreement" } });
    expect(
      screen.getByText("Al Hamdaniyah Tower Legal Doc 1"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Shariah Compliance Attestation"),
    ).not.toBeInTheDocument();
    fireEvent.change(selects[1], { target: { value: "" } });

    fireEvent.change(selects[2], { target: { value: "Submitted" } });
    expect(screen.getByText("Valuation & Yield Audit")).toBeInTheDocument();
    expect(
      screen.queryByText("Al Hamdaniyah Tower Legal Doc 1"),
    ).not.toBeInTheDocument();
    fireEvent.change(selects[2], { target: { value: "" } });

    // Open and close DocumentDetailDrawer
    fireEvent.click(screen.getByTestId("doc-card-doc-2"));
    expect(screen.getByTestId("doc-drawer")).toHaveTextContent(
      "Drawer Doc: Valuation & Yield Audit",
    );

    fireEvent.click(screen.getByRole("button", { name: "Close Drawer" }));
    expect(screen.queryByTestId("doc-drawer")).not.toBeInTheDocument();
  });

  it("handles empty and rejected API responses gracefully", async () => {
    mockedGetPartnerDocuments.mockRejectedValueOnce(new Error("Network error"));

    render(<PartnerDocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText("No documents found.")).toBeInTheDocument();
    });
  });
});
