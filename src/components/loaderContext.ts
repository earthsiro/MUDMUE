import { createContext, useContext } from "react";

/**
 * context ของตัวโหลดเต็มจอ — แยกจาก Loader.tsx เพราะไฟล์ที่ export component
 * ต้องไม่ export อย่างอื่นปน (ไม่งั้น Vite fast refresh รีโหลดทั้งหน้าแทนที่จะอัปเดตแค่ component)
 */
export interface LoaderContextProps {
    showLoader: () => void;
    hideLoader: () => void;
}

export const LoaderContext = createContext<LoaderContextProps>({
    showLoader: () => {},
    hideLoader: () => {},
});

export const useLoader = () => useContext(LoaderContext);
