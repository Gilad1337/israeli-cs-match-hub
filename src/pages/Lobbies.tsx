import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { LobbyCard } from "@/components/LobbyCard";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Filter, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Lobby {
  id: string;
  game_mode: string;
  map: string;
  max_players: number;
  status: string;
  creator_id: string;
  profiles: {
    username: string;
  } | null;
}

interface LobbyMemberCount {
  lobby_id: string;
  count: number;
}

const GAME_MODES = ["All", "5v5 Competitive", "Wingman", "Surf", "Retake"];

export default function Lobbies() {
  const { user } = useAuth();
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [selectedMode, setSelectedMode] = useState("All");

  const fetchLobbies = async () => {
    let query = supabase
      .from("lobbies")
      .select(`
        id,
        game_mode,
        map,
        max_players,
        status,
        creator_id,
        profiles:creator_id (
          username
        )
      `)
      .order("created_at", { ascending: false });

    if (selectedMode !== "All") {
      query = query.eq("game_mode", selectedMode);
    }

    const { data, error } = await query;

    if (error) {
      toast.error("Failed to load lobbies");
      return;
    }

    setLobbies(data || []);

    // Fetch member counts for each lobby
    if (data && data.length > 0) {
      const lobbyIds = data.map((l) => l.id);
      const { data: membersData } = await supabase
        .from("lobby_members")
        .select("lobby_id")
        .in("lobby_id", lobbyIds);

      if (membersData) {
        const counts: Record<string, number> = {};
        membersData.forEach((m) => {
          counts[m.lobby_id] = (counts[m.lobby_id] || 0) + 1;
        });
        setMemberCounts(counts);
      }
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchLobbies();

    // Subscribe to real-time updates
    const channel = supabase
      .channel("lobbies-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobbies" },
        () => fetchLobbies()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobby_members" },
        () => fetchLobbies()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedMode]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="container mx-auto px-4 pt-24 pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-gaming text-3xl md:text-4xl font-bold text-foreground">
              Active <span className="text-primary">Lobbies</span>
            </h1>
            <p className="text-muted-foreground mt-1">
              Find a lobby to join or create your own
            </p>
          </div>

          {user && (
            <Link to="/lobbies/create">
              <Button variant="gaming" size="lg">
                <Plus className="w-5 h-5" />
                Create Lobby
              </Button>
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
          <Filter className="w-5 h-5 text-muted-foreground flex-shrink-0" />
          {GAME_MODES.map((mode) => (
            <button
              key={mode}
              onClick={() => setSelectedMode(mode)}
              className={`px-4 py-2 rounded-lg font-gaming text-sm whitespace-nowrap transition-all ${
                selectedMode === mode
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Lobbies Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : lobbies.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg mb-4">
              No lobbies found. Be the first to create one!
            </p>
            {user && (
              <Link to="/lobbies/create">
                <Button variant="gaming">Create Lobby</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lobbies.map((lobby) => (
              <LobbyCard
                key={lobby.id}
                id={lobby.id}
                gameMode={lobby.game_mode}
                map={lobby.map}
                currentPlayers={memberCounts[lobby.id] || 0}
                maxPlayers={lobby.max_players}
                status={lobby.status}
                creatorName={lobby.profiles?.username || "Unknown"}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
