import { Chip, ChipRow, GroupLabel, Stars, TextInput } from "../chim.styles";
import { IconMapPin, IconPencil, IconSearch, IconTrash } from "../../../components/appIcons";
import { cardSurface, color, radius } from "../../../styles/theme";

import { Place } from "./mockPlace";
import React from "react";
import styled from "styled-components";

export type SortKey = "rating" | "distance" | "name";

export interface LatLng {
    lat: number;
    lng: number;
}

interface SidebarProps {
    places: Place[];
    search: string;
    setSearch: (val: string) => void;
    sortBy: SortKey;
    setSortBy: (val: SortKey) => void;
    /** 0 = ทั้งหมด */
    minRating: number;
    setMinRating: (val: number) => void;
    currentLocation?: LatLng | null;
    selectedPlaceId: number | null;
    setSelectedPlaceId: (id: number) => void;
    onDeletePlace?: (id: number) => void;
    onEditPlace?: (id: number) => void;
    /** อยู่ใน bottom sheet บนมือถือ → ไม่ต้องมีกรอบการ์ดซ้อนอีกชั้น */
    bare?: boolean;
}

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: "rating", label: "คะแนน" },
    { key: "distance", label: "ระยะทาง" },
    { key: "name", label: "ชื่อร้าน" },
];

const RATING_FILTERS: { value: number; label: string }[] = [
    { value: 0, label: "ทั้งหมด" },
    { value: 3, label: "3+" },
    { value: 4, label: "4+" },
    { value: 4.5, label: "4.5+" },
];

/** ระยะทางเส้นตรงระหว่างสองพิกัด (กม.) */
function haversineKm(a: LatLng, b: LatLng) {
    const R = 6371;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

function formatDistance(km: number) {
    if (km < 1) return `${Math.round(km * 1000)} ม. จากคุณ`;
    return `${km.toFixed(1)} กม. จากคุณ`;
}

const Container = styled.div<{ $bare: boolean }>`
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    ${({ $bare }) => ($bare ? "" : `${cardSurface} border-radius: ${radius.lg};`)}
`;

const Controls = styled.div<{ $bare: boolean }>`
    padding: ${({ $bare }) => ($bare ? "0 0 8px" : "18px 18px 8px")};
    display: flex;
    flex-direction: column;
    gap: 14px;
`;

const SearchField = styled.div`
    position: relative;

    input {
        padding-left: 42px;
    }
    svg {
        position: absolute;
        left: 14px;
        top: 50%;
        transform: translateY(-50%);
        color: ${color.subtle};
        pointer-events: none;
    }
`;

const ResultCount = styled.div<{ $bare: boolean }>`
    font-size: 13px;
    color: ${color.muted};
    padding: ${({ $bare }) => ($bare ? "4px 0 8px" : "4px 18px 8px")};
`;

const List = styled.ul<{ $bare: boolean }>`
    list-style: none;
    margin: 0;
    padding: ${({ $bare }) => ($bare ? "0 0 8px" : "0 12px 12px")};
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
`;

const Item = styled.li<{ $selected: boolean }>`
    display: flex;
    align-items: flex-start;
    border-radius: ${radius.lg};
    background: ${({ $selected }) => ($selected ? color.primaryTint : color.surface)};
    border: 1.5px solid ${({ $selected }) => ($selected ? color.primary : color.lineSoft)};
    transition: background 0.15s ease, border-color 0.15s ease;

    &:hover {
        border-color: ${({ $selected }) => ($selected ? color.primary : color.line)};
    }
`;

/** ทั้งก้อนข้อมูลร้านคือปุ่ม "เลือก" — ปุ่มแก้ไข/ลบเป็นพี่น้องกัน ไม่ซ้อนปุ่มในปุ่ม */
const ItemMain = styled.button`
    flex: 1;
    min-width: 0;
    padding: 14px 4px 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-align: left;
    font-family: inherit;
    color: ${color.ink};
    background: none;
    border: none;
    border-radius: ${radius.lg};
    cursor: pointer;

    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: -3px;
    }
`;

const Name = styled.span`
    font-size: 16px;
    font-weight: 600;
`;

const Meta = styled.span`
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: ${color.muted};
`;

const Review = styled.span`
    font-size: 14px;
    color: ${color.inkSoft};
    line-height: 1.45;
`;

const Actions = styled.div`
    display: flex;
    padding: 6px 6px 0 0;
`;

const ActionButton = styled.button<{ $danger?: boolean }>`
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: ${({ $danger }) => ($danger ? color.dangerInk : color.inkSoft)};
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover {
        background: ${({ $danger }) => ($danger ? color.dangerTint : color.hover)};
    }
    &:focus-visible {
        outline: 3px solid ${color.primary};
        outline-offset: -3px;
    }
`;

const Empty = styled.li`
    padding: 32px 16px;
    text-align: center;
    color: ${color.muted};
`;

const Sidebar: React.FC<SidebarProps> = ({
    places,
    search,
    setSearch,
    sortBy,
    setSortBy,
    minRating,
    setMinRating,
    currentLocation,
    selectedPlaceId,
    setSelectedPlaceId,
    onDeletePlace,
    onEditPlace,
    bare = false,
}) => {
    const keyword = search.trim().toLowerCase();

    const filtered = places
        .filter((p) => {
            const matchKeyword =
                !keyword || p.name.toLowerCase().includes(keyword) || p.review.toLowerCase().includes(keyword);
            return matchKeyword && p.rating >= minRating;
        })
        .map((p) => ({
            place: p,
            distanceKm: currentLocation ? haversineKm(currentLocation, p) : null,
        }));

    const sorted = [...filtered].sort((a, b) => {
        switch (sortBy) {
            case "distance":
                // ไม่รู้ตำแหน่งผู้ใช้ก็เรียงไม่ได้ — ปล่อยลำดับเดิมไว้
                if (a.distanceKm === null || b.distanceKm === null) return 0;
                return a.distanceKm - b.distanceKm;
            case "name":
                return a.place.name.localeCompare(b.place.name, "th");
            case "rating":
            default:
                return b.place.rating - a.place.rating;
        }
    });

    const searchId = bare ? "chim-search-sheet" : "chim-search";

    return (
        <Container $bare={bare}>
            <Controls $bare={bare}>
                <div>
                    <GroupLabel as="label" htmlFor={searchId}>
                        ค้นหาร้านอาหาร
                    </GroupLabel>
                    <SearchField>
                        <IconSearch size={18} />
                        <TextInput
                            id={searchId}
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="ชื่อร้าน หรือ รายละเอียด..."
                        />
                    </SearchField>
                </div>

                <div role="group" aria-label="เรียงลำดับ">
                    <GroupLabel>เรียงลำดับ</GroupLabel>
                    <ChipRow>
                        {SORT_OPTIONS.map((option) => (
                            <Chip
                                key={option.key}
                                type="button"
                                $active={sortBy === option.key}
                                aria-pressed={sortBy === option.key}
                                onClick={() => setSortBy(option.key)}
                            >
                                {option.label}
                            </Chip>
                        ))}
                    </ChipRow>
                </div>

                <div role="group" aria-label="คะแนนขั้นต่ำ">
                    <GroupLabel>คะแนนขั้นต่ำ</GroupLabel>
                    <ChipRow>
                        {RATING_FILTERS.map((filter) => (
                            <Chip
                                key={filter.value}
                                type="button"
                                $active={minRating === filter.value}
                                aria-pressed={minRating === filter.value}
                                onClick={() => setMinRating(filter.value)}
                            >
                                {filter.label}
                            </Chip>
                        ))}
                    </ChipRow>
                </div>
            </Controls>

            <ResultCount $bare={bare} aria-live="polite">
                {sorted.length} ร้าน
            </ResultCount>

            <List $bare={bare}>
                {sorted.map(({ place, distanceKm }) => {
                    const selected = selectedPlaceId === place.id;
                    return (
                        <Item key={place.id} $selected={selected}>
                            <ItemMain type="button" aria-pressed={selected} onClick={() => setSelectedPlaceId(place.id)}>
                                <Name>{place.name}</Name>
                                <Meta>
                                    <Stars rating={place.rating} />
                                    {place.rating}/5
                                </Meta>
                                {place.review && <Review>{place.review}</Review>}
                                {distanceKm !== null && (
                                    <Meta>
                                        <IconMapPin size={14} />
                                        {formatDistance(distanceKm)}
                                    </Meta>
                                )}
                            </ItemMain>
                            {(onEditPlace || onDeletePlace) && (
                                <Actions>
                                    {onEditPlace && (
                                        <ActionButton
                                            type="button"
                                            aria-label={`แก้ไข ${place.name}`}
                                            title="แก้ไข"
                                            onClick={() => onEditPlace(place.id)}
                                        >
                                            <IconPencil size={19} />
                                        </ActionButton>
                                    )}
                                    {onDeletePlace && (
                                        <ActionButton
                                            type="button"
                                            $danger
                                            aria-label={`ลบ ${place.name}`}
                                            title="ลบ"
                                            onClick={() => onDeletePlace(place.id)}
                                        >
                                            <IconTrash size={19} />
                                        </ActionButton>
                                    )}
                                </Actions>
                            )}
                        </Item>
                    );
                })}
                {sorted.length === 0 && <Empty>ไม่พบร้าน</Empty>}
            </List>
        </Container>
    );
};

export default Sidebar;
