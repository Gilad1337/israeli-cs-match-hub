import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Users, Map, Gamepad, Loader2, UserPlus, UserMinus, Crown } from "lucide-react";

interface Lobby {
  id: string;
  game_mode: string;
  map: string;
  max_players: number;
  description: string | null;
  status: string;
  creator_id: string;
  created_at: string;
  profiles: {
    username: string;
  } | null;
}

interface LobbyMember {
  id: string;
  user_id: string;
  joined_at: string;
  profiles: {
    username: string;
  } | null;
}

export default function LobbyDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [members, setMembers] = useState<LobbyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const isMember = members.some((m) => m.user_id === user?.id);
  const isCreator = lobby?.creator_id === user?.id;
  const isFull = members.length >= (lobby?.max_players || 0);

  const fetchLobby = async () => {
    if (!id) return;

    const { data: lobbyData, error: lobbyError } = await supabase
      .from("lobbies")
      .select(`
        id,
        game_mode,
        map,
        max_players,
        description,
        status,
        creator_id,
        created_at,
        profiles:creator_id (
          username
        )
      `)
      .eq("id", id)
      .maybeSingle();

    if (lobbyError || !lobbyData) {
      toast.error("Lobby not found");
      navigate("/lobbies");
      return;
    }

    setLobby(lobbyData);

    const { data: membersData } = await supabase
      .from("lobby_members")
      .select(`
        id,
        user_id,
        joined_at,
        profiles:user_id (
          username
        )
      `)
      .eq("lobby_id", id)
      .order("joined_at", { ascending: true });

    setMembers(membersData || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchLobby();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`lobby-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobbies", filter: `id=eq.${id}` },
        () => fetchLobby()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lobby_members", filter: `lobby_id=eq.${id}` },
        () => fetchLobby()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const handleJoin = async () => {
    if (!user) {
      toast.error("Please log in to join a lobby");
      navigate("/auth");
      return;
    }

    setActionLoading(true);

    const { error } = await supabase.from("lobby_members").insert({
      lobby_id: id,
      user_id: user.id,
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("You're already in this lobby");
      } else {
        toast.error("Failed to join lobby");
      }
    } else {
      toast.success("Joined lobby!");
    }

    setActionLoading(false);
  };

  const handleLeave = async () => {
    if (!user) return;

    setActionLoading(true);

    const { error } = await supabase
      .from("lobby_members")
      .delete()
      .eq("lobby_id", id)
      .eq("user_id", user.id);

    if (error) {
      toast.error("Failed to leave lobby");
    } else {
      toast.success("Left lobby");
    }

    setActionLoading(false);
  };

  const getStatusColor = () => {
    switch (lobby?.status) {
      case "waiting":
        return "bg-secondary/20 text-secondary border-secondary/50";
      case "full":
        return "bg-primary/20 text-primary border-primary/50";
      case "in_progress":
        return "bg-accent/20 text-accent border-accent/50";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusText = () => {
    if (lobby?.status === "full") return "Lobby Full - Server Starting Soon";
    return `Waiting for players (${members.length}/${lobby?.max_players})`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (!lobby) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-3xl mx-auto">
          {/* Back Button */}
          <Link to="/lobbies" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Lobbies</span>
          </Link>

          {/* Lobby Info Card */}
          <div className="glass-card rounded-2xl p-8 mb-6 animate-slide-up">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Gamepad className="w-9 h-9 text-primary" />
                </div>
                <div>
                  <h1 className="font-gaming text-2xl md:text-3xl font-bold text-foreground">
                    {lobby.game_mode}
                  </h1>
                  <p className="text-muted-foreground">
                    Created by {lobby.profiles?.username || "Unknown"}
                  </p>
                </div>
              </div>
              <Badge className={`${getStatusColor()} border font-gaming text-sm px-4 py-2`}>
                {lobby.status === "waiting" ? "Waiting" : lobby.status === "full" ? "Full" : "In Progress"}
              </Badge>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl">
                <Map className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Map</p>
                  <p className="font-semibold text-foreground">{lobby.map}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl">
                <Users className="w-5 h-5 text-secondary" />
                <div>
                  <p className="text-sm text-muted-foreground">Players</p>
                  <p className="font-semibold text-foreground">
                    {members.length} / {lobby.max_players}
                  </p>
                </div>
              </div>
            </div>

            {lobby.description && (
              <div className="p-4 bg-muted/50 rounded-xl mb-6">
                <p className="text-sm text-muted-foreground mb-1">Description</p>
                <p className="text-foreground">{lobby.description}</p>
              </div>
            )}

            {/* Status Message */}
            <div className={`p-4 rounded-xl text-center font-gaming ${getStatusColor()} border`}>
              {getStatusText()}
            </div>
          </div>

          {/* Players List */}
          <div className="glass-card rounded-2xl p-8 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <h2 className="font-gaming text-xl font-bold text-foreground mb-6">
              Players ({members.length}/{lobby.max_players})
            </h2>

            {members.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No players yet. Be the first to join!
              </p>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-primary font-bold">
                        {member.profiles?.username?.charAt(0).toUpperCase() || "?"}
                      </span>
                    </div>
                    <span className="font-semibold text-foreground flex-1">
                      {member.profiles?.username || "Unknown"}
                    </span>
                    {member.user_id === lobby.creator_id && (
                      <Crown className="w-5 h-5 text-primary" />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-8">
              {!user ? (
                <Link to="/auth">
                  <Button variant="gaming" className="w-full" size="lg">
                    Log in to Join
                  </Button>
                </Link>
              ) : isMember ? (
                <Button
                  variant="outline"
                  className="w-full border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  size="lg"
                  onClick={handleLeave}
                  disabled={actionLoading}
                >
                  <UserMinus className="w-5 h-5" />
                  {actionLoading ? "Leaving..." : "Leave Lobby"}
                </Button>
              ) : isFull ? (
                <Button variant="ghost" className="w-full" size="lg" disabled>
                  Lobby is Full
                </Button>
              ) : (
                <Button
                  variant="gaming"
                  className="w-full"
                  size="lg"
                  onClick={handleJoin}
                  disabled={actionLoading}
                >
                  <UserPlus className="w-5 h-5" />
                  {actionLoading ? "Joining..." : "Join Lobby"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
