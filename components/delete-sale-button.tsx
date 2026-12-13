"use client";

export function DeleteSaleButton() {
  return (
    <button
      type="submit"
      className="btn btn-danger !min-h-9 !px-3 !text-xs"
      onClick={(event) => {
        if (!confirm("Delete this sale? Stock will be returned.")) event.preventDefault();
      }}
    >
      Delete
    </button>
  );
}
