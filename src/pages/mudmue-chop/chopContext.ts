import type { ChopData } from "../../types/chop";
import { useOutletContext } from "react-router-dom";

/** ของที่ MudmueChopPage ส่งให้หน้าลูกผ่าน <Outlet context> */
export interface ChopOutletContext {
    data: ChopData;
    /** แก้ข้อมูลแล้วบันทึกลงเครื่องทันที */
    update: (fn: (prev: ChopData) => ChopData) => void;
    notify: (message: string) => void;
}

export const useChop = () => useOutletContext<ChopOutletContext>();
