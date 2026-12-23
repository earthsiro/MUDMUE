import { JimDifficulty } from "../../types/jim";

/** ข้อความที่หลายหน้าของ Jim ใช้ร่วมกัน */

export const DIFFICULTY_LABEL: Record<JimDifficulty, string> = {
    easy: "Easy",
    normal: "Normal",
    hard: "Hard",
};

const CODE_LABELS: Record<string, string> = {
    Semicolon: ";",
    Quote: "'",
    Comma: ",",
    Period: ".",
    Slash: "/",
    Space: "␣",
    BracketLeft: "[",
    BracketRight: "]",
};

export const keyLabel = (code: string): string =>
    CODE_LABELS[code] ?? code.replace(/^Key/, "").replace(/^Digit/, "").replace(/^Numpad/, "N");
