import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Post, Comment } from '../types';

interface CommentModalProps {
  visible: boolean;
  post: Post;
  onClose: () => void;
}

export default function CommentModal({ visible, post, onClose }: CommentModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (visible) {
      fetchComments();
    }
  }, [visible]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles:user_id (
            id,
            username,
            full_name,
            avatar_url
          )
        `)
        .eq('post_id', post.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComments(data || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from('comments').insert([
        {
          post_id: post.id,
          user_id: user?.id,
          content: newComment.trim(),
        },
      ]);

      if (error) throw error;

      setNewComment('');
      fetchComments();
    } catch (error) {
      console.error('Error submitting comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return date.toLocaleDateString();
  };

  const renderComment = ({ item }: { item: Comment }) => (
    <View className="px-4 py-3 border-b border-gray-100">
      <View className="flex-row items-start">
        <View className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary items-center justify-center mr-3">
          <Text className="text-white text-sm font-bold">
            {item.profiles?.full_name?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center mb-1">
            <Text className="font-bold text-gray-800 mr-2">
              {item.profiles?.full_name}
            </Text>
            <Text className="text-gray-500 text-xs">
              {formatDate(item.created_at)}
            </Text>
          </View>
          <Text className="text-gray-700">{item.content}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-white"
      >
        {/* Header */}
        <View className="bg-white border-b border-gray-200 pt-12 pb-4 px-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-gray-800">Comments</Text>
            <TouchableOpacity onPress={onClose}>
              <Text className="text-primary font-semibold text-base">Close</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Post Info */}
        <View className="bg-purple-50 p-4 border-b border-gray-200">
          <View className="flex-row items-center mb-2">
            <View className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary items-center justify-center mr-3">
              <Text className="text-white text-sm font-bold">
                {post.profiles?.full_name?.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text className="font-bold text-gray-800">
                {post.profiles?.full_name}
              </Text>
              <Text className="text-gray-500 text-xs">
                @{post.profiles?.username}
              </Text>
            </View>
          </View>
          {post.content && (
            <Text className="text-gray-700" numberOfLines={3}>
              {post.content}
            </Text>
          )}
        </View>

        {/* Comments List */}
        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#9333EA" />
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => item.id}
            renderItem={renderComment}
            ListEmptyComponent={
              <View className="items-center py-10">
                <Text className="text-4xl mb-2">💬</Text>
                <Text className="text-gray-500">No comments yet</Text>
                <Text className="text-gray-400 text-sm">Be the first to comment!</Text>
              </View>
            }
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}

        {/* Input */}
        <View className="border-t border-gray-200 p-4 bg-white">
          <View className="flex-row items-center">
            <TextInput
              className="flex-1 bg-gray-100 rounded-full px-4 py-3 mr-2 text-gray-800"
              placeholder="Add a comment..."
              placeholderTextColor="#9CA3AF"
              value={newComment}
              onChangeText={setNewComment}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              className={`rounded-full p-3 ${
                newComment.trim() && !submitting ? 'bg-primary' : 'bg-gray-300'
              }`}
              onPress={submitComment}
              disabled={!newComment.trim() || submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text className="text-white font-bold">➤</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}