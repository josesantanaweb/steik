import { NextRequest, NextResponse } from "next/server";
import { getTeamMatches } from "@/modules/matches/actions";

interface TeamMatchesRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: TeamMatchesRouteContext,
) {
  const { id } = await params;
  const result = await getTeamMatches(id, request.nextUrl.searchParams);
  return NextResponse.json(result, { status: result.status });
}
