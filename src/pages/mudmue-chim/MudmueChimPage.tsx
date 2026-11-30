import { IconClose, IconList, IconPlus } from "../../components/appIcons";
import { Place, places as mockPlaces } from "./components/mockPlace";
import { PlaceDraft, PlaceForm } from "./components/PlaceForm";
import React, { useEffect, useState } from "react";
import Sidebar, { SortKey } from "./components/Sidebar";
import { color, glass, layout, radius, shadow } from "../../styles/theme";

import { ChokButton } from "../mudmue-pick/chok.styles";
import FoodMap from "./components/FoodMap";
import { PageHeader } from "../../components/PageHeader";
import { Sheet } from "../../components/Sheet";
import { breakpoints } from "../../styles/breakpoints";
import styled from "styled-components";

/**
 * MUDMUE Chim — แผนที่ปักหมุด & รีวิวร้านอาหาร (ทิศทาง B · Phase 3 ของ redesign)
 *
 * จอคอม: แผนที่ (การ์ดมุมโค้ง) + แผงรายการร้านด้านขวา กว้างยืดตามจอ 300–400px
 * แท็บเล็ต/มือถือ: แผนที่เต็มพื้นที่ + ปุ่ม "รายการร้าน" ลอยด้านล่าง → bottom sheet
 * หน้าต่างทุกอันใช้ `Sheet` กลาง (ไม่ใช้ modal ของ daisyUI แล้ว)
 */

const STORAGE_KEY = "mudmue-chim-places";

function loadPlaces(): Place[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as Place[];
    } catch {
        // ignore
    }
    return mockPlaces;
}

function savePlaces(places: Place[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(places));
}

const EMPTY_DRAFT: PlaceDraft = { name: "", review: "", rating: 5 };

const FoodMapPageContainer = styled.div`
    width: 100%;
    max-width: ${layout.pageMax};
    margin: 0 auto;
    height: 100%;
    display: flex;
    flex-direction: column;
`;

/* กินพื้นที่ที่เหลือจาก PageHeader แทนการหักความสูงหัวเพจเป็นตัวเลขตายตัว */
const FoodMapContent = styled.div`
    width: 100%;
    flex: 1;
    min-height: 0;
    padding: 0 24px 24px;
    display: flex;
    gap: 16px;

    @media (max-width: ${breakpoints.tablet}px) {
        padding: 0 16px 16px;
    }
    @media (max-width: ${breakpoints.mobile}px) {
        padding: 0 10px 10px;
    }
`;

/** การ์ดแผนที่ — มุมโค้งตัดขอบแผนที่ Leaflet ด้วย overflow: hidden */
const MapCard = styled.div`
    flex: 1;
    min-width: 0;
    position: relative;
    border-radius: ${radius.lg};
    overflow: hidden;
    border: 1px solid ${glass.border};
    box-shadow: ${shadow.card};
    background: ${color.surface};
`;

const SidebarColumn = styled.div`
    flex: 0 0 clamp(300px, 28vw, 400px);
    min-height: 0;
    display: flex;
    flex-direction: column;

    @media (max-width: ${breakpoints.tablet}px) {
        display: none;
    }
`;

/** ของที่ลอยบนแผนที่ — อยู่เหนือ pane/control ของ Leaflet (สูงสุด 1000 ภายในหน้านี้) */
const floating = `
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1000;
    border-radius: ${radius.pill};
    box-shadow: ${shadow.raised};
`;

/** แถบบอกใบ้ให้แตะบนแผนที่ โผล่หลังกดปุ่ม "เพิ่มร้านอาหาร" */
const MapHint = styled.div`
    ${floating}
    top: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
    width: max-content;
    max-width: calc(100% - 120px);
    padding: 6px 6px 6px 18px;
    background: ${color.primary};
    color: ${color.onPrimary};
    font-size: 15px;
    font-weight: 500;

    button {
        flex: none;
        width: 36px;
        height: 36px;
        display: grid;
        place-items: center;
        border: none;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.18);
        color: inherit;
        cursor: pointer;
    }
    button:hover {
        background: rgba(255, 255, 255, 0.3);
    }
    button:focus-visible {
        outline: 3px solid ${color.onPrimary};
        outline-offset: 1px;
    }

    /* จอแคบ: ไม่จัดกลาง แต่วางระหว่างปุ่มซูม (ซ้าย) กับปุ่มกลับตำแหน่ง (ขวา) — กลางจอจะทับปุ่มกลับตำแหน่ง */
    @media (max-width: ${breakpoints.mobile}px) {
        left: 60px;
        right: 70px;
        transform: none;
        width: auto;
        max-width: none;
        padding-left: 14px;
        font-size: 14px;
        line-height: 1.35;
    }
`;

const PinListButton = styled.button`
    ${floating}
    bottom: 16px;
    display: none;
    align-items: center;
    gap: 8px;
    min-height: 52px;
    padding: 0 22px;
    border: 1px solid ${glass.border};
    background: ${glass.bgStrong};
    -webkit-backdrop-filter: ${glass.blur};
    backdrop-filter: ${glass.blur};
    color: ${color.ink};
    font-family: inherit;
    font-size: 16px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;

    &:hover {
        background: ${color.surface};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: 2px;
    }

    @media (max-width: ${breakpoints.tablet}px) {
        display: inline-flex;
    }
`;

export const FoodMapPage: React.FC = () => {
    const [places, setPlaces] = useState<Place[]>(loadPlaces);
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState<SortKey>("rating");
    const [minRating, setMinRating] = useState(0);
    const [showAddHint, setShowAddHint] = useState(false);
    const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
    const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);

    // Get current location on mount
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setCurrentLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    });
                },
                (error) => {
                    console.warn("Geolocation error:", error);
                    // Default to Bangkok if geolocation fails
                    setCurrentLocation({ lat: 13.7563, lng: 100.5018 });
                }
            );
        } else {
            // Fallback to Bangkok
            setCurrentLocation({ lat: 13.7563, lng: 100.5018 });
        }
    }, []);

    // หน้าต่างปักหมุดใหม่ / แก้ไข / รายการร้าน (มือถือ)
    const [pendingLocation, setPendingLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [addDraft, setAddDraft] = useState<PlaceDraft>(EMPTY_DRAFT);
    const [editingPlace, setEditingPlace] = useState<Place | null>(null);
    const [editDraft, setEditDraft] = useState<PlaceDraft>(EMPTY_DRAFT);
    const [showPinList, setShowPinList] = useState(false);

    const handleMapClick = (lat: number, lng: number) => {
        setShowAddHint(false);
        setPendingLocation({ lat, lng });
        setAddDraft(EMPTY_DRAFT);
    };

    const handleAddPin = () => {
        if (!pendingLocation || !addDraft.name.trim()) return;
        const newPlace: Place = {
            id: Date.now(),
            name: addDraft.name.trim(),
            lat: pendingLocation.lat,
            lng: pendingLocation.lng,
            rating: addDraft.rating,
            review: addDraft.review.trim(),
        };
        const updated = [...places, newPlace];
        setPlaces(updated);
        savePlaces(updated);
        setSelectedPlaceId(newPlace.id);
        setPendingLocation(null);
    };

    const handleDeletePlace = (id: number) => {
        const updated = places.filter((p) => p.id !== id);
        setPlaces(updated);
        savePlaces(updated);
        if (selectedPlaceId === id) setSelectedPlaceId(null);
    };

    const handleOpenEdit = (id: number) => {
        const place = places.find((p) => p.id === id);
        if (!place) return;
        setEditingPlace(place);
        setEditDraft({ name: place.name, review: place.review, rating: place.rating });
    };

    const handleSaveEdit = () => {
        if (!editingPlace || !editDraft.name.trim()) return;
        const updated = places.map((p) =>
            p.id === editingPlace.id
                ? { ...p, name: editDraft.name.trim(), review: editDraft.review.trim(), rating: editDraft.rating }
                : p
        );
        setPlaces(updated);
        savePlaces(updated);
        setEditingPlace(null);
    };

    const sidebarProps = {
        places,
        search,
        setSearch,
        sortBy,
        setSortBy,
        minRating,
        setMinRating,
        currentLocation,
        selectedPlaceId,
        onDeletePlace: handleDeletePlace,
    };

    return (
        <FoodMapPageContainer>
            <PageHeader
                crumbs={[{ name: "MUDMUE Chim" }, { name: "แผนที่ร้าน" }]}
                title="MUDMUE Chim"
                subtitle="บันทึกและค้นหาร้านอาหารที่คุณชิมมาแล้ว"
                actions={
                    <ChokButton type="button" $tone="primary" onClick={() => setShowAddHint(true)}>
                        <IconPlus size={18} />
                        เพิ่มร้านอาหาร
                    </ChokButton>
                }
            />

            <FoodMapContent>
                <MapCard>
                    <FoodMap
                        places={places}
                        selectedPlaceId={selectedPlaceId}
                        currentLocation={currentLocation}
                        onMapClick={handleMapClick}
                    />
                    {showAddHint && (
                        <MapHint role="status">
                            <span>แตะตำแหน่งบนแผนที่เพื่อปักหมุดร้าน</span>
                            <button type="button" aria-label="ยกเลิกการปักหมุด" onClick={() => setShowAddHint(false)}>
                                <IconClose size={18} />
                            </button>
                        </MapHint>
                    )}
                    <PinListButton type="button" onClick={() => setShowPinList(true)}>
                        <IconList size={20} />
                        รายการร้าน ({places.length})
                    </PinListButton>
                </MapCard>

                <SidebarColumn>
                    <Sidebar {...sidebarProps} setSelectedPlaceId={setSelectedPlaceId} onEditPlace={handleOpenEdit} />
                </SidebarColumn>
            </FoodMapContent>

            <Sheet
                open={pendingLocation !== null}
                onClose={() => setPendingLocation(null)}
                title="ปักหมุดร้านอาหาร"
                footer={
                    <>
                        <ChokButton type="button" $tone="neutral" onClick={() => setPendingLocation(null)}>
                            ยกเลิก
                        </ChokButton>
                        <ChokButton
                            type="submit"
                            form="chim-add-form"
                            $tone="primary"
                            disabled={!addDraft.name.trim()}
                        >
                            บันทึก
                        </ChokButton>
                    </>
                }
            >
                <PlaceForm
                    id="chim-add-form"
                    value={addDraft}
                    onChange={setAddDraft}
                    onSubmit={handleAddPin}
                    coords={pendingLocation}
                />
            </Sheet>

            <Sheet
                open={editingPlace !== null}
                onClose={() => setEditingPlace(null)}
                title="แก้ไขร้านอาหาร"
                footer={
                    <>
                        <ChokButton type="button" $tone="neutral" onClick={() => setEditingPlace(null)}>
                            ยกเลิก
                        </ChokButton>
                        <ChokButton
                            type="submit"
                            form="chim-edit-form"
                            $tone="primary"
                            disabled={!editDraft.name.trim()}
                        >
                            บันทึก
                        </ChokButton>
                    </>
                }
            >
                <PlaceForm id="chim-edit-form" value={editDraft} onChange={setEditDraft} onSubmit={handleSaveEdit} />
            </Sheet>

            {/* มือถือ/แท็บเล็ต — Sidebar ตัวเดียวกับจอคอม ตัวกรอง/เรียงลำดับจึงเป็นชุดเดียวกัน */}
            <Sheet open={showPinList} onClose={() => setShowPinList(false)} title="รายการร้านอาหาร" size="tall">
                <Sidebar
                    {...sidebarProps}
                    bare
                    setSelectedPlaceId={(id) => {
                        setSelectedPlaceId(id);
                        setShowPinList(false);
                    }}
                    onEditPlace={(id) => {
                        setShowPinList(false);
                        handleOpenEdit(id);
                    }}
                />
            </Sheet>
        </FoodMapPageContainer>
    );
};

export default FoodMapPage;
