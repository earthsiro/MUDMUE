import { ChopEditPage } from "../pages/mudmue-chop/ChopEditPage";
import { ChopMenuPage } from "../pages/mudmue-chop/ChopMenuPage";
import { ChopOverview } from "../pages/mudmue-chop/ChopOverview";
import { ChopPickPage } from "../pages/mudmue-chop/ChopPickPage";
import { FoodMapPage } from "../pages/mudmue-chim/MudmueChimPage";
import { MudmueChopPage } from "../pages/mudmue-chop/MudmueChopPage";
import { HomePage } from "../pages/home/HomePage";
import { MainLayout } from "../pages/MainLayout";
import { MudmueDashboard } from "../pages/mudmue-pick/dashboard/MudmueDashboard";
import { MudmueHanCalculator } from "../pages/mudmue-han/calculator/MudmueHanCalculator";
import { MudmueHanHistory } from "../pages/mudmue-han/history/MudmueHanHistory";
import { MudmueHanPage } from "../pages/mudmue-han/MudmueHanPage";
import { MudmueHanSettings } from "../pages/mudmue-han/settings/MudmueHanSettings";
import { PianoLibrary } from "../pages/mudmue-jim/piano/PianoLibrary";
import { PianoPlay } from "../pages/mudmue-jim/piano/PianoPlay";
import { JimCalibrate } from "../pages/mudmue-jim/calibrate/JimCalibrate";
import { JimLibrary } from "../pages/mudmue-jim/library/JimLibrary";
import { JimPlay } from "../pages/mudmue-jim/play/JimPlay";
import { JimSettings } from "../pages/mudmue-jim/settings/JimSettings";
import { MudmueJimPage } from "../pages/mudmue-jim/MudmueJimPage";
import { MudmueHistory } from "../pages/mudmue-pick/history/MudmueHistory";
import { MudmueMatchmaker } from "../pages/mudmue-pick/matchmaker/MudmueMatchmaker";
import { MudmuePickPage } from "../pages/mudmue-pick/MudmuePickPage";
import { MudmueProfile } from "../pages/mudmue-pick/profile/MudmueProfile";
import { Navigate, createBrowserRouter } from "react-router-dom";

import { StoryBookPage } from "../pages/StoryBookPage";
import { WWDraftBoard } from "../pages/ww-draft/draft/WWDraftBoard";
import { WWDraftPage } from "../pages/ww-draft/WWDraftPage";
import { WWMatchHistory } from "../pages/ww-draft/history/WWMatchHistory";
import { WWPoolManager } from "../pages/ww-draft/pool/WWPoolManager";
import { WWTimerSettings } from "../pages/ww-draft/settings/WWTimerSettings";







export const routes = [
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { path: "", element: <HomePage /> },
      {
        path: "chok",
        element: <MudmuePickPage />,
        children: [
          { index: true, element: <Navigate to="match-maker" replace /> },
          { path: "match-maker", element: <MudmueMatchmaker /> },
          { path: "history", element: <MudmueHistory /> },
          { path: "dashboard", element: <MudmueDashboard /> },
          { path: "profile", element: <MudmueProfile /> },
        ],
      },
      {
        path: "han",
        element: <MudmueHanPage />,
        children: [
          { index: true, element: <Navigate to="calculator" replace /> },
          { path: "calculator", element: <MudmueHanCalculator /> },
          { path: "history", element: <MudmueHanHistory /> },
          { path: "settings", element: <MudmueHanSettings /> },
        ],
      },
      {
        path: "ww-draft",
        element: <WWDraftPage />,
        children: [
          { index: true, element: <Navigate to="draft" replace /> },
          { path: "draft", element: <WWDraftBoard /> },
          { path: "pool", element: <WWPoolManager /> },
          { path: "settings", element: <WWTimerSettings /> },
          { path: "history", element: <WWMatchHistory /> },
        ],
      },
      {
        path: "jim",
        element: <MudmueJimPage />,
        children: [
          { index: true, element: <Navigate to="songs" replace /> },
          { path: "songs", element: <JimLibrary /> },
          { path: "piano", element: <PianoLibrary /> },
          { path: "settings", element: <JimSettings /> },
        ],
      },
      // หน้าเล่นอยู่นอก layout ของ Jim เพราะต้องเต็มจอ
      { path: "jim/play/:trackId", element: <JimPlay /> },
      { path: "jim/calibrate", element: <JimCalibrate /> },
      { path: "jim/piano/play/:id", element: <PianoPlay /> },
      // เดิมแอปนี้อยู่ที่ /pick — ลิงก์/bookmark เก่ายังใช้ได้
      { path: "pick", element: <Navigate to="/chok" replace /> },
      { path: "pick/*", element: <Navigate to="/chok" replace /> },
      // { path: "leader-board", element: <LeaderBoardPage /> },
      { path: "chim", element: <FoodMapPage /> },
      // three.js ก้อนใหญ่ — โหลดเฉพาะตอนเปิดหน้านี้
      {
        path: "khueng",
        lazy: async () => ({
          Component: (await import("../pages/mudmue-khueng/MudmueKhuengPage")).MudmueKhuengPage,
        }),
      },
      // หน้าทดลอง: เมนูแบบใหม่ (ไม้เต็มจอ + วงแหวนความตึง) — ถ้าเลือกแบบนี้ค่อยย้ายไปแทน /khueng
      {
        path: "khueng/next",
        lazy: async () => ({
          Component: (await import("../pages/mudmue-khueng/KhuengNextPage")).KhuengNextPage,
        }),
      },
      {
        path: "chop",
        element: <MudmueChopPage />,
        children: [
          { index: true, element: <ChopOverview /> },
          { path: "pick", element: <ChopPickPage /> },
          { path: "menu/:menuId", element: <ChopMenuPage /> },
          { path: "menu/:menuId/edit", element: <ChopEditPage /> },
          { path: "*", element: <Navigate to="/chop" replace /> },
        ],
      },
      { path: "story-book", element: <StoryBookPage /> },
    ],
  },
  // {
  //   path: "/story-book",
  //   element: <StoryBookPage />,
  // },
];
export const routerConfigs = createBrowserRouter(routes, {
  basename: "/MUDMUE",
});
