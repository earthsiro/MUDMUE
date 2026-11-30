import { ReactNode, useState } from "react";
import styled, { keyframes } from "styled-components";

import IconPunchLeft from "../assets/punch-left-blue.png";
import IconPunchRight from "../assets/punch-right-red.png";

import { color, glass, radius, shadow } from "../styles/theme";

import { LoaderContext } from "./loaderContext";

/** พื้นหลังมืดจางๆ คลุมทั้งจอ + การ์ดกระจกตรงกลางที่หมัดสองข้างชนกัน */
const Backdrop = styled.div`
    position: fixed;
    inset: 0;
    z-index: 3000;
    display: grid;
    place-items: center;
    background: ${color.scrim};
`;

const Card = styled.div`
    position: relative;
    width: min(320px, 86vw);
    height: 200px;
    border-radius: ${radius.xl};
    background: ${glass.bgStrong};
    border: 1px solid ${glass.border};
    -webkit-backdrop-filter: ${glass.blur};
    backdrop-filter: ${glass.blur};
    box-shadow: ${shadow.raised};
`;

const punchLeftAnim = keyframes`
  0% { transform: translateX(0); }
  20% { transform: translateX(-70px); }
  50% { transform: translateX(0); }
  70% { transform: translateX(-40px); }
  100% { transform: translateX(0); }
`;

const PunchLeft = styled.img`
    position: absolute;
    left: 22%;
    top: 60px;
    z-index: 2;
    animation: ${punchLeftAnim} 1.8s cubic-bezier(0.77, 0, 0.175, 1) infinite;
`;

// หมัดขวา เลื่อนไป-กลับ และชนกัน (กลับด้านทิศ)
const punchRightAnim = keyframes`
  0% { transform: translateX(0); }
  20% { transform: translateX(70px); }
  50% { transform: translateX(0); }
  70% { transform: translateX(40px); }
  100% { transform: translateX(0); }
`;

const PunchRight = styled.img`
    position: absolute;
    right: 22%;
    top: 60px;
    z-index: 2;
    animation: ${punchRightAnim} 1.8s cubic-bezier(0.77, 0, 0.175, 1) infinite;
`;

// Provider component
export const LoaderProvider = ({ children }: { children: ReactNode }) => {
    const [visible, setVisible] = useState(false);

    const showLoader = () => setVisible(true);
    const hideLoader = () => setVisible(false);

    return (
        <LoaderContext.Provider value={{ showLoader, hideLoader }}>
            {children}
            {visible && (
                <Backdrop role="status" aria-live="polite">
                    <Card>
                        <PunchLeft src={IconPunchLeft} alt="" style={{ width: 80, height: 80 }} />
                        <PunchRight src={IconPunchRight} alt="" style={{ width: 80, height: 80 }} />
                        <span className="sr-only">กำลังโหลด</span>
                    </Card>
                </Backdrop>
            )}
        </LoaderContext.Provider>
    );
};

