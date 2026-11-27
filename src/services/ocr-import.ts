export function shouldApplyOcrResult(
  currentText: string,
  revisionAtStart: number,
  currentRevision: number,
) {
  return !currentText.trim() && revisionAtStart === currentRevision;
}
