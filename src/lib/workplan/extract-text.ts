// Pulls raw text/tables out of an uploaded workplan file so it can be sent
// to Claude for structuring. Supports the four formats the firm actually uses.

const MAX_CHARS = 120_000;

export async function extractTextFromFile(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const ext = fileName.toLowerCase().split(".").pop();

  let text: string;

  switch (ext) {
    case "docx": {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
      break;
    }
    case "xlsx":
    case "xls": {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const parts: string[] = [];
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        if (csv.trim()) {
          parts.push(`--- Sheet: ${sheetName} ---\n${csv}`);
        }
      }
      text = parts.join("\n\n");
      break;
    }
    case "csv": {
      text = buffer.toString("utf-8");
      break;
    }
    case "pdf": {
      const pdfParse = (await import("pdf-parse")).default;
      const result = await pdfParse(buffer);
      text = result.text;
      break;
    }
    default:
      throw new Error(
        `Unsupported file type ".${ext}". Please upload a .docx, .xlsx, .csv, or .pdf file.`
      );
  }

  text = text.trim();
  if (!text) {
    throw new Error(
      "No readable text was found in this file. It may be a scanned image without a text layer."
    );
  }

  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS);
  }

  return text;
}
